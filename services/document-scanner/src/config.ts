export interface ScannerConfig {
  supabaseUrl: string;
  serviceRoleKey: string;
  bucket: string;
  workerId: string;
  provider: string;
  clamdHost: string;
  clamdPort: number;
  clamdTimeoutMs: number;
  pollIntervalMs: number;
  healthPort: number;
  scanOnce: boolean;
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function positiveInteger(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

export function readScannerConfig(): ScannerConfig {
  const supabaseUrl = required('SUPABASE_URL');
  const parsedUrl = new URL(supabaseUrl);
  if (parsedUrl.protocol !== 'https:' && parsedUrl.hostname !== 'localhost') {
    throw new Error('SUPABASE_URL must use HTTPS outside localhost');
  }

  const workerId = process.env.SCANNER_WORKER_ID?.trim() || `clamav-${process.env.HOSTNAME || 'worker'}`;
  if (workerId.length > 160) throw new Error('SCANNER_WORKER_ID exceeds 160 characters');

  return {
    supabaseUrl: parsedUrl.toString().replace(/\/$/, ''),
    serviceRoleKey: required('SUPABASE_SERVICE_ROLE_KEY'),
    bucket: process.env.DOCUMENT_BUCKET?.trim() || 'matter-documents',
    workerId,
    provider: process.env.SCANNER_PROVIDER?.trim() || 'clamav-private',
    clamdHost: process.env.CLAMD_HOST?.trim() || 'clamav',
    clamdPort: positiveInteger('CLAMD_PORT', 3310),
    clamdTimeoutMs: positiveInteger('CLAMD_TIMEOUT_MS', 120_000),
    pollIntervalMs: positiveInteger('SCAN_POLL_INTERVAL_MS', 5_000),
    healthPort: positiveInteger('HEALTH_PORT', 8080),
    scanOnce: process.env.SCAN_ONCE === 'true',
  };
}
