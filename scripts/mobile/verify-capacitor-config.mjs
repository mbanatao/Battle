import { existsSync, readFileSync } from 'node:fs';

const configPath = process.argv[2] ?? 'capacitor.config.json';
const failures = [];

if (!existsSync(configPath)) {
  console.error(`Missing ${configPath}`);
  process.exit(1);
}

let config;
try {
  config = JSON.parse(readFileSync(configPath, 'utf8'));
} catch (error) {
  const detail = error instanceof Error ? error.message : String(error);
  console.error(`Invalid JSON in ${configPath}: ${detail}`);
  process.exit(1);
}

const requireEqual = (actual, expected, label) => {
  if (actual !== expected) {
    failures.push(
      `${label} must be ${JSON.stringify(expected)}; received ${JSON.stringify(actual)}`,
    );
  }
};

requireEqual(config.appId, 'ph.com.batalla.battle', 'appId');
requireEqual(config.appName, 'Battle', 'appName');
requireEqual(config.webDir, 'mobile-shell', 'webDir');
requireEqual(config.server?.url, 'https://battletested.vercel.app', 'server.url');
requireEqual(config.server?.androidScheme, 'https', 'server.androidScheme');
requireEqual(config.server?.cleartext, false, 'server.cleartext');
requireEqual(config.android?.allowMixedContent, false, 'android.allowMixedContent');
requireEqual(config.android?.useLegacyBridge, false, 'android.useLegacyBridge');
requireEqual(config.server?.errorPath, 'offline.html', 'server.errorPath');

if (
  Array.isArray(config.server?.allowNavigation) &&
  config.server.allowNavigation.length > 0
) {
  failures.push('server.allowNavigation must remain unset for the private shell');
}

for (const path of ['mobile-shell/index.html', 'mobile-shell/offline.html']) {
  if (!existsSync(path)) failures.push(`Missing required shell file: ${path}`);
}

let remoteUrl;
try {
  remoteUrl = new URL(config.server?.url ?? '');
} catch {
  failures.push('server.url must be a valid absolute URL');
}

if (remoteUrl) {
  if (remoteUrl.protocol !== 'https:') {
    failures.push('The Android shell must load only HTTPS');
  }
  if (remoteUrl.username || remoteUrl.password) {
    failures.push('The Android shell URL must not contain credentials');
  }
}

if (failures.length > 0) {
  console.error('Android shell validation failed:\n');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(
  'Android shell validation passed: identity, HTTPS, WebView and offline gates are intact.',
);
