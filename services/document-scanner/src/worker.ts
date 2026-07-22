import { createHash, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { getClamdInfo, hashClamdResponse, scanWithClamd, type ClamdInfo } from './clamd';
import { readScannerConfig } from './config';
import {
  createScannerRepository,
  type ClaimedScanJob,
  type ScannerRepository,
} from './repository';

interface WorkerState {
  ready: boolean;
  currentJobId: string | null;
  lastCompletedAt: string | null;
  lastError: string | null;
}

function log(event: string, details: Record<string, unknown> = {}): void {
  process.stdout.write(`${JSON.stringify({
    timestamp: new Date().toISOString(),
    event,
    ...details,
  })}\n`);
}

function diagnostic(error: unknown): string {
  const message = error instanceof Error ? error.message : 'Unknown scanner worker error';
  return message.replace(/[\r\n\t]+/g, ' ').slice(0, 1000);
}

function sleep(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, milliseconds);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    }, { once: true });
  });
}

function startHealthServer(port: number, state: WorkerState): void {
  const server = createServer((request, response) => {
    const path = request.url?.split('?')[0] ?? '/';
    if (path === '/healthz') {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ ok: true }));
      return;
    }
    if (path === '/readyz') {
      response.writeHead(state.ready ? 200 : 503, { 'content-type': 'application/json' });
      response.end(JSON.stringify({
        ready: state.ready,
        busy: state.currentJobId !== null,
        lastCompletedAt: state.lastCompletedAt,
        lastError: state.lastError,
      }));
      return;
    }
    response.writeHead(404, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ error: 'Not found' }));
  });

  server.listen(port, '0.0.0.0', () => log('scanner.health.started', { port }));
  process.once('SIGTERM', () => server.close());
  process.once('SIGINT', () => server.close());
}

async function withLeaseHeartbeat<T>(
  repository: ScannerRepository,
  job: ClaimedScanJob,
  workerId: string,
  task: () => Promise<T>,
): Promise<T> {
  let heartbeatError: Error | null = null;
  const timer = setInterval(() => {
    void repository.renewLease(job, workerId).catch((error: unknown) => {
      heartbeatError = error instanceof Error ? error : new Error('Lease renewal failed');
    });
  }, 4 * 60 * 1000);

  try {
    const result = await task();
    if (heartbeatError) throw heartbeatError;
    return result;
  } finally {
    clearInterval(timer);
  }
}

async function recordWorkerError(
  repository: ScannerRepository,
  job: ClaimedScanJob,
  workerId: string,
  error: unknown,
  stage: string,
): Promise<void> {
  const message = diagnostic(error);
  await repository.recordResult({
    jobId: job.job_id,
    claimToken: job.claim_token,
    workerId,
    result: 'error',
    resultVerified: false,
    error: message,
    metadata: {
      stage,
      retryable: true,
      object_sha256: job.sha256,
    },
  });
}

async function processJob(input: {
  job: ClaimedScanJob;
  repository: ScannerRepository;
  workerId: string;
  clamd: { host: string; port: number; timeoutMs: number };
  clamdInfo: ClamdInfo;
}): Promise<string> {
  const { job, repository, workerId, clamd, clamdInfo } = input;

  return withLeaseHeartbeat(repository, job, workerId, async () => {
    const bytes = await repository.download(job.storage_path);
    if (bytes.byteLength !== job.size_bytes) {
      throw new Error(`Stored object size mismatch: expected ${job.size_bytes}, received ${bytes.byteLength}`);
    }

    const objectSha256 = createHash('sha256').update(bytes).digest('hex');
    if (objectSha256 !== job.sha256) {
      throw new Error('Stored object SHA-256 does not match the immutable document version');
    }

    const providerJobId = randomUUID();
    const scanStartedAt = new Date();
    const result = await scanWithClamd(bytes, clamd);
    const scanCompletedAt = new Date();
    const commonMetadata: Record<string, unknown> = {
      engine_name: clamdInfo.engineName,
      engine_version: clamdInfo.engineVersion,
      definition_version: clamdInfo.definitionVersion,
      definition_date: clamdInfo.definitionDate,
      object_sha256: objectSha256,
      mime_type: job.mime_type,
      size_bytes: bytes.byteLength,
      scan_started_at: scanStartedAt.toISOString(),
      scan_completed_at: scanCompletedAt.toISOString(),
      duration_ms: scanCompletedAt.getTime() - scanStartedAt.getTime(),
      clamd_response_sha256: hashClamdResponse(result.response),
    };

    if (result.status === 'error') {
      return repository.recordResult({
        jobId: job.job_id,
        claimToken: job.claim_token,
        workerId,
        result: 'error',
        resultVerified: false,
        providerJobId,
        error: result.diagnostic,
        metadata: {
          ...commonMetadata,
          stage: 'clamd_scan',
          retryable: true,
        },
      });
    }

    return repository.recordResult({
      jobId: job.job_id,
      claimToken: job.claim_token,
      workerId,
      result: result.status,
      resultVerified: true,
      providerJobId,
      metadata: {
        ...commonMetadata,
        detection_name: result.status === 'infected' ? result.detectionName : null,
      },
    });
  });
}

async function main(): Promise<void> {
  const config = readScannerConfig();
  const state: WorkerState = {
    ready: false,
    currentJobId: null,
    lastCompletedAt: null,
    lastError: null,
  };
  const controller = new AbortController();
  process.once('SIGTERM', () => controller.abort());
  process.once('SIGINT', () => controller.abort());
  startHealthServer(config.healthPort, state);

  const repository = createScannerRepository({
    supabaseUrl: config.supabaseUrl,
    serviceRoleKey: config.serviceRoleKey,
    bucket: config.bucket,
  });
  const clamdOptions = {
    host: config.clamdHost,
    port: config.clamdPort,
    timeoutMs: config.clamdTimeoutMs,
  };
  const clamdInfo = await getClamdInfo(clamdOptions);
  state.ready = true;
  log('scanner.ready', {
    workerId: config.workerId,
    provider: config.provider,
    engine: clamdInfo.engineName,
    engineVersion: clamdInfo.engineVersion,
    definitionVersion: clamdInfo.definitionVersion,
  });

  while (!controller.signal.aborted) {
    let job: ClaimedScanJob | null = null;
    try {
      job = await repository.claimJob(config.workerId, config.provider);
      if (!job) {
        if (config.scanOnce) break;
        await sleep(config.pollIntervalMs, controller.signal);
        continue;
      }

      state.currentJobId = job.job_id;
      state.lastError = null;
      log('scanner.job.claimed', {
        jobId: job.job_id,
        versionId: job.version_id,
        attemptCount: job.attempt_count,
        leaseExpiresAt: job.lease_expires_at,
      });

      const reportSha256 = await processJob({
        job,
        repository,
        workerId: config.workerId,
        clamd: clamdOptions,
        clamdInfo,
      });
      state.lastCompletedAt = new Date().toISOString();
      log('scanner.job.completed', {
        jobId: job.job_id,
        versionId: job.version_id,
        reportSha256,
      });
    } catch (error: unknown) {
      state.lastError = diagnostic(error);
      log('scanner.job.failed', {
        jobId: job?.job_id ?? null,
        versionId: job?.version_id ?? null,
        error: state.lastError,
      });

      if (job) {
        try {
          await recordWorkerError(repository, job, config.workerId, error, 'worker');
        } catch (recordError: unknown) {
          log('scanner.job.error_record_failed', {
            jobId: job.job_id,
            versionId: job.version_id,
            error: diagnostic(recordError),
          });
        }
      }
    } finally {
      state.currentJobId = null;
    }

    if (config.scanOnce) break;
  }

  state.ready = false;
  log('scanner.stopped');
}

void main().catch((error: unknown) => {
  log('scanner.fatal', { error: diagnostic(error) });
  process.exitCode = 1;
});
