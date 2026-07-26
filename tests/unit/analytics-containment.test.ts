import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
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

describe('privacy-safe public analytics', () => {
  it('mounts PostHog only inside the public route group', () => {
    const rootLayout = readRepositoryFile('src/app/layout.tsx');
    const publicLayout = readRepositoryFile('src/app/(public)/layout.tsx');

    expect(rootLayout).not.toMatch(/PublicAnalyticsProvider|posthog-js/);
    expect(publicLayout).toContain('PublicAnalyticsProvider');

    for (const absolutePath of findTypeScriptFiles(join(sourceRoot, 'app'))) {
      const path = relative(repositoryRoot, absolutePath).replaceAll('\\', '/');
      if (!path.includes('(dashboard)') && !path.includes('/login/') && !path.includes('/portal/')) {
        continue;
      }

      expect(readFileSync(absolutePath, 'utf8')).not.toMatch(/PublicAnalyticsProvider|posthog-js/);
    }
  });

  it('uses explicit conversion events and privacy protections', () => {
    const analytics = readRepositoryFile('src/lib/analytics/public.ts');
    const provider = readRepositoryFile('src/components/analytics/PublicAnalyticsProvider.tsx');
    const form = readRepositoryFile('src/components/forms/ConsultationForm.tsx');

    expect(analytics).toContain("cookieless_mode: 'on_reject'");
    expect(analytics).toContain("person_profiles: 'identified_only'");
    expect(analytics).toContain('autocapture: false');
    expect(analytics).toContain('capture_pageview: false');
    expect(analytics).toContain("blockSelector: '[data-ph-no-capture]'");
    expect(analytics).toContain('maskAllInputs: true');
    expect(provider).toContain("capturePublicEvent('public_page_viewed'");
    expect(provider).toContain("capturePublicEvent('public_cta_clicked'");
    expect(form).toContain('data-ph-no-capture');
    expect(form).toContain("capturePublicEvent('consultation_request_succeeded'");
  });

  it('does not expose a first-party PostHog ingestion proxy', () => {
    const nextConfig = readRepositoryFile('next.config.ts');

    expect(nextConfig).not.toContain("source: '/ingest");
    expect(nextConfig).not.toContain('us-assets.i.posthog.com');
  });
});
