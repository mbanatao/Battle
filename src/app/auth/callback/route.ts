import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

function resolveDestination(requestedPath: string | null) {
  if (requestedPath?.startsWith('/dashboard')) {
    return requestedPath;
  }

  if (requestedPath?.startsWith('/portal')) {
    return requestedPath;
  }

  return '/dashboard';
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const requestedPath = url.searchParams.get('next');
  const destination = resolveDestination(requestedPath);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(destination, url.origin));
    }
  }

  const loginPath = destination.startsWith('/portal') ? '/portal/login' : '/login';
  return NextResponse.redirect(new URL(`${loginPath}?error=auth_callback`, url.origin));
}
