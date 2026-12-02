import 'server-only';

import { getSupabasePublicConfig, officeSchema } from './config';

import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';

let adminClient: SupabaseClient | null = null;

export function getSupabaseAdminClient() {
  if (officeSchema === 'batalla') throw new Error('Project-wide administration is unavailable in the shared office database.');
  if (adminClient) {
    return adminClient;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !secretKey) {
    throw new Error(
      'Supabase server access is not configured. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY.',
    );
  }

  adminClient = createSupabaseClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });

  return adminClient;
}

// The shared deployment holds only a Batalla inquiry credential. It cannot
// administer the project's Auth users or bypass another application's RLS.
export function getInquiryClient() {
  if (officeSchema === 'public') return getSupabaseAdminClient();

  const config = getSupabasePublicConfig();
  const credential = process.env.BATALLA_INQUIRY_CREDENTIAL;
  if (!config || !credential) throw new Error('Batalla inquiry access is not configured.');

  return createSupabaseClient(config.url, config.key, {
    db: { schema: officeSchema },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { 'X-Batalla-Inquiry': credential } },
  });
}
