import { NextResponse } from 'next/server';
import { sanitizeOfficeDestination, shouldChallengeMfa } from '@/lib/auth/mfa';
import { createClient } from '@/lib/supabase/server';

function resolveDestination(requestedPath: string | null) {
  if (requestedPath?.startsWith('/portal') && !requestedPath.startsWith('//') && !requestedPath.includes('\\')) {
    return requestedPath;
  }

  return sanitizeOfficeDestination(requestedPath);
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
      if (destination.startsWith('/dashboard')) {
        const assurance = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

        if (!assurance.error && shouldChallengeMfa(assurance.data)) {
          const challengeUrl = new URL('/login/mfa', url.origin);
          challengeUrl.searchParams.set('next', destination);
          return NextResponse.redirect(challengeUrl);
        }
      }

      return NextResponse.redirect(new URL(destination, url.origin));
    }
  }

  const loginPath = destination.startsWith('/portal') ? '/portal/login' : '/login';
  return NextResponse.redirect(new URL(`${loginPath}?error=auth_callback`, url.origin));
}
