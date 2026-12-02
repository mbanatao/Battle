// A shared Supabase project uses Batalla's own Data API schema.
export const officeSchema = process.env.NEXT_PUBLIC_BATALLA_SHARED_DATABASE === 'true'
  ? 'batalla'
  : 'public';

export function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  return { url, key };
}

export function isSupabaseConfigured() {
  return getSupabasePublicConfig() !== null;
}
