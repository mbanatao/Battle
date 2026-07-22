import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface ClaimedScanJob {
  job_id: string;
  firm_id: string;
  matter_id: string;
  document_id: string;
  version_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  sha256: string;
  attempt_count: number;
  claim_token: string;
  lease_expires_at: string;
}

export interface ScanResultInput {
  jobId: string;
  claimToken: string;
  workerId: string;
  result: 'clean' | 'infected' | 'error';
  resultVerified: boolean;
  providerJobId?: string;
  error?: string;
  metadata: Record<string, unknown>;
}

export interface ScannerRepository {
  claimJob(workerId: string, provider: string): Promise<ClaimedScanJob | null>;
  renewLease(job: ClaimedScanJob, workerId: string): Promise<string>;
  download(storagePath: string): Promise<Uint8Array>;
  recordResult(input: ScanResultInput): Promise<string>;
}

function firstRow<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

export function createScannerRepository(input: {
  supabaseUrl: string;
  serviceRoleKey: string;
  bucket: string;
}): ScannerRepository {
  const client: SupabaseClient = createClient(input.supabaseUrl, input.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });

  return {
    async claimJob(workerId, provider) {
      const { data, error } = await client.rpc('claim_document_scan_job', {
        p_worker_id: workerId,
        p_provider: provider,
      });
      if (error) throw new Error(`Unable to claim a document scan job: ${error.message}`);
      return firstRow(data as ClaimedScanJob[] | null);
    },

    async renewLease(job, workerId) {
      const { data, error } = await client.rpc('renew_document_scan_lease', {
        p_job_id: job.job_id,
        p_claim_token: job.claim_token,
        p_worker_id: workerId,
      });
      if (error) throw new Error(`Unable to renew the document scan lease: ${error.message}`);
      if (typeof data !== 'string') throw new Error('The lease renewal did not return an expiry timestamp');
      return data;
    },

    async download(storagePath) {
      const { data, error } = await client.storage.from(input.bucket).download(storagePath);
      if (error || !data) {
        throw new Error(`Unable to download the quarantined object: ${error?.message ?? 'empty response'}`);
      }
      return new Uint8Array(await data.arrayBuffer());
    },

    async recordResult(result) {
      const { data, error } = await client.rpc('record_document_scan_result', {
        p_job_id: result.jobId,
        p_claim_token: result.claimToken,
        p_worker_id: result.workerId,
        p_result: result.result,
        p_result_verified: result.resultVerified,
        p_provider_job_id: result.providerJobId ?? null,
        p_error: result.error ?? null,
        p_metadata: result.metadata,
      });
      if (error) throw new Error(`Unable to record the document scan result: ${error.message}`);
      if (typeof data !== 'string' || !/^[0-9a-f]{64}$/.test(data)) {
        throw new Error('The scan-result service did not return a valid report hash');
      }
      return data;
    },
  };
}
