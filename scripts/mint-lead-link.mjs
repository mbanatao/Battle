#!/usr/bin/env node
/**
 * Mint a unique outreach link for one prospect.
 *
 * Each link carries a random `?lead=<token>`. When the prospect opens it, the
 * site identifies their browser as `lead_<token>` in PostHog and stitches their
 * whole visit (and return visits) to that person — so you can sort prospects by
 * engagement and see who is most interested.
 *
 * The prospect's real NAME (if you pass one) is written as a PostHog person
 * property so the person shows up named in the UI. Names live in PostHog only —
 * never committed to this repo.
 *
 * Usage:
 *   node scripts/mint-lead-link.mjs --name "Juan Dela Cruz"
 *   node scripts/mint-lead-link.mjs --name "Maria Santos" --note "referral: Atty. Cruz" --path /book
 *   node scripts/mint-lead-link.mjs                       # anonymous token only
 *
 * Env (optional):
 *   NEXT_PUBLIC_SITE_URL        base URL for the link (default https://battletested.vercel.app)
 *   NEXT_PUBLIC_POSTHOG_KEY     public project token; required only to pre-set the name
 *   POSTHOG_CAPTURE_HOST        default https://us.i.posthog.com
 */

import crypto from 'node:crypto';

function getArg(flag, fallback = undefined) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const name = getArg('--name');
const note = getArg('--note');
const path = getArg('--path', '/');
const base = (getArg('--base', process.env.NEXT_PUBLIC_SITE_URL) ?? 'https://battletested.vercel.app').replace(/\/+$/, '');

const token = crypto.randomBytes(6).toString('base64url'); // ~8 url-safe chars
const distinctId = `lead_${token}`;

const normalizedPath = path.startsWith('/') ? path : `/${path}`;
const link = `${base}${normalizedPath}?lead=${token}`;

async function preSetPerson() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || !name) return false;

  const host = (process.env.POSTHOG_CAPTURE_HOST ?? 'https://us.i.posthog.com').replace(/\/+$/, '');
  const set = {
    name,
    lead_token: token,
    lead_source: 'outreach',
    lead_link_created_at: new Date().toISOString(),
  };
  if (note) set.lead_note = note;

  const res = await fetch(`${host}/capture/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: key,
      event: '$identify',
      distinct_id: distinctId,
      properties: { $set: set },
    }),
  });
  if (!res.ok) {
    console.error(`\n! Could not pre-set name in PostHog (HTTP ${res.status}). The link still works; name will attach on first visit or can be set in the UI.`);
    return false;
  }
  return true;
}

const named = await preSetPerson();

console.log('');
console.log('Prospect :', name ?? '(anonymous — no name set)');
if (note) console.log('Note     :', note);
console.log('Token    :', token);
console.log('PostHog  :', distinctId, named ? '(name pre-set)' : '(name not set)');
console.log('');
console.log('Send this link:');
console.log(link);
console.log('');
