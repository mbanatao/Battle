#!/usr/bin/env node
/**
 * Mint a privacy-safe outreach link.
 *
 * The `ref` is an opaque campaign code. It must be mapped to a prospect only in
 * the firm's protected system of record, never in PostHog, a URL label, git, or
 * this script's arguments/output.
 */

import crypto from 'node:crypto';

function getArg(flag, fallback = undefined) {
  const index = process.argv.indexOf(flag);
  return index !== -1 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

if (process.argv.includes('--name') || process.argv.includes('--note')) {
  console.error('Do not pass names or notes. Store any person-to-ref mapping only in the protected office system.');
  process.exit(1);
}

function campaignValue(flag, fallback) {
  const raw = String(getArg(flag, fallback) ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._~-]/g, '')
    .slice(0, 100);

  if (!/^[a-z0-9][a-z0-9._~-]{0,99}$/.test(raw)) {
    console.error(`${flag} must be a non-personal campaign slug.`);
    process.exit(1);
  }
  return raw;
}

const base = String(
  getArg('--base', process.env.NEXT_PUBLIC_SITE_URL) ?? 'https://battletested.vercel.app',
).replace(/\/+$/, '');
const pathArg = String(getArg('--path', '/'));
if (!/^\/[A-Za-z0-9/_-]*$/.test(pathArg)) {
  console.error('--path must be a site pathname such as / or /book.');
  process.exit(1);
}

const ref = crypto.randomBytes(12).toString('base64url');
const params = new URLSearchParams({
  ref,
  utm_source: campaignValue('--source', 'direct-outreach'),
  utm_medium: campaignValue('--medium', 'outreach'),
  utm_campaign: campaignValue('--campaign', 'general'),
});
const content = getArg('--content');
if (content) {
  params.set('utm_content', campaignValue('--content', content));
}

console.log('');
console.log('Anonymous outreach ref:', ref);
console.log('Send this link:');
console.log(`${base}${pathArg}?${params.toString()}`);
console.log('');
console.log('Keep any person-to-ref mapping only in the protected office system.');
