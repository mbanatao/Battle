import { createHash } from 'node:crypto';
import { createConnection, type Socket } from 'node:net';

export interface ClamdInfo {
  engineName: string;
  engineVersion: string;
  definitionVersion: string;
  definitionDate: string;
  rawVersion: string;
}

export type ClamdScanResult =
  | { status: 'clean'; response: string }
  | { status: 'infected'; response: string; detectionName: string }
  | { status: 'error'; response: string; diagnostic: string };

export interface ClamdClientOptions {
  host: string;
  port: number;
  timeoutMs: number;
  chunkSize?: number;
}

function createSocket(options: ClamdClientOptions): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ host: options.host, port: options.port });
    const onError = (error: Error) => {
      socket.destroy();
      reject(error);
    };

    socket.once('error', onError);
    socket.setTimeout(options.timeoutMs, () => {
      socket.destroy(new Error('ClamD request timed out'));
    });
    socket.once('connect', () => {
      socket.off('error', onError);
      resolve(socket);
    });
  });
}

function write(socket: Socket, data: Uint8Array): Promise<void> {
  return new Promise((resolve, reject) => {
    const onError = (error: Error) => {
      socket.off('error', onError);
      reject(error);
    };
    socket.once('error', onError);
    socket.write(data, () => {
      socket.off('error', onError);
      resolve();
    });
  });
}

function readResponse(socket: Socket): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    socket.on('data', (chunk: Buffer) => chunks.push(chunk));
    socket.once('error', reject);
    socket.once('end', () => resolve(Buffer.concat(chunks)));
    socket.once('close', (hadError) => {
      if (!hadError) resolve(Buffer.concat(chunks));
    });
  });
}

async function command(options: ClamdClientOptions, name: string): Promise<string> {
  const socket = await createSocket(options);
  const responsePromise = readResponse(socket);
  await write(socket, Buffer.from(`z${name}\0`, 'utf8'));
  socket.end();
  const response = await responsePromise;
  return response.toString('utf8').replaceAll('\0', '\n').trim();
}

export function parseVersionCommands(response: string): ClamdInfo {
  const lines = response.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const versionLine = lines[0] ?? '';
  const commandLine = lines.find((line) => line.startsWith('COMMANDS:')) ?? '';

  if (!versionLine.startsWith('ClamAV ')) {
    throw new Error(`Unexpected ClamD version response: ${versionLine || 'empty response'}`);
  }
  if (!commandLine.split(/\s+/).includes('INSTREAM')) {
    throw new Error('The connected ClamD does not advertise INSTREAM support');
  }

  const [enginePart, definitionVersion = 'unknown', definitionDate = 'unknown'] = versionLine.split('/');
  return {
    engineName: 'ClamAV',
    engineVersion: enginePart.replace(/^ClamAV\s+/, '').trim(),
    definitionVersion: definitionVersion.trim(),
    definitionDate: definitionDate.trim(),
    rawVersion: versionLine,
  };
}

export function parseScanReply(response: string): ClamdScanResult {
  const normalized = response.replaceAll('\0', '').trim();
  if (/^stream:\s+OK$/i.test(normalized)) {
    return { status: 'clean', response: normalized };
  }

  const infected = normalized.match(/^stream:\s+(.+)\s+FOUND$/i);
  if (infected?.[1]) {
    return {
      status: 'infected',
      response: normalized,
      detectionName: infected[1].trim(),
    };
  }

  const error = normalized.match(/^stream:\s+(.+)\s+ERROR$/i);
  return {
    status: 'error',
    response: normalized,
    diagnostic: error?.[1]?.trim() || normalized || 'ClamD returned an empty scan response',
  };
}

export function hashClamdResponse(response: string): string {
  return createHash('sha256').update(response, 'utf8').digest('hex');
}

export async function getClamdInfo(options: ClamdClientOptions): Promise<ClamdInfo> {
  return parseVersionCommands(await command(options, 'VERSIONCOMMANDS'));
}

export async function scanWithClamd(
  bytes: Uint8Array,
  options: ClamdClientOptions,
): Promise<ClamdScanResult> {
  const socket = await createSocket(options);
  const responsePromise = readResponse(socket);
  const chunkSize = options.chunkSize ?? 64 * 1024;

  await write(socket, Buffer.from('zINSTREAM\0', 'utf8'));
  for (let offset = 0; offset < bytes.byteLength; offset += chunkSize) {
    const chunk = bytes.subarray(offset, Math.min(offset + chunkSize, bytes.byteLength));
    const length = Buffer.allocUnsafe(4);
    length.writeUInt32BE(chunk.byteLength, 0);
    await write(socket, length);
    await write(socket, chunk);
  }

  await write(socket, Buffer.alloc(4));
  socket.end();
  const response = (await responsePromise).toString('utf8');
  return parseScanReply(response);
}
