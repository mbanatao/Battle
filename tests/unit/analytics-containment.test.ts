import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const repositoryRoot = process.cwd();
const sourceRoot = join(repositoryRoot, 'src');

function readRepositoryFile(path: string) {
  return readFileSync(join(repositoryRoot, path), 'utf8');
}

function findTypeScriptFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      return findTypeScriptFiles(path);
    }
    return entry.isFile() && ['.ts', '.tsx'].includes(extname(entry.name)) ? [path] : [];
  });
}

describe('third-party analytics containment', () => {
  it('keeps application source free of browser analytics', () => {
    const sourceFiles = findTypeScriptFiles(sourceRoot);

    expect(sourceFiles.length).toBeGreaterThan(0);

    for (const path of sourceFiles) {
      const source = readFileSync(path, 'utf8');
      expect(source).not.toMatch(
        /PostHogProvider|posthog-js|@vercel\/analytics|@vercel\/speed-insights/,
      );
    }
  });

  it('does not expose a first-party PostHog ingestion proxy', () => {
    const nextConfig = readRepositoryFile('next.config.ts');

    expect(nextConfig).not.toContain("source: '/ingest");
    expect(nextConfig).not.toContain('us.i.posthog.com');
    expect(nextConfig).not.toContain('us-assets.i.posthog.com');
  });

  it('removes the legacy provider and named outreach-link generator', () => {
    expect(
      existsSync(join(repositoryRoot, 'src', 'components', 'analytics', 'PostHogProvider.tsx')),
    ).toBe(false);
    expect(existsSync(join(repositoryRoot, 'scripts', 'mint-lead-link.mjs'))).toBe(false);
  });
});
