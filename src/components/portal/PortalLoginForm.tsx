'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, LockKeyhole, MailCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function PortalLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [sendingLink, setSendingLink] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get('error') === 'auth_callback' ? 'That secure link could not be completed. Request a new one.' : null,
  );
  const [notice, setNotice] = useState<string | null>(null);

  const requestedPath = searchParams.get('next');
  const destination = requestedPath?.startsWith('/portal') ? requestedPath : '/portal';

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const normalizedEmail = email.trim().toLowerCase();
    const password = String(formData.get('password') ?? '');

    setSubmittingPassword(true);
    setError(null);
    setNotice(null);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (signInError) {
        setError('The email or password was not accepted.');
        return;
      }

      router.replace(destination);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The client login service is unavailable.');
    } finally {
      setSubmittingPassword(false);
    }
  }

  async function sendSecureLink() {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError('Enter the email address approved by the law office.');
      return;
    }

    setSendingLink(true);
    setError(null);
    setNotice(null);

    try {
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      callbackUrl.searchParams.set('next', destination);
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: callbackUrl.toString(),
        },
      });

      if (signInError) {
        setError('The secure link could not be sent. Confirm the email address and try again.');
        return;
      }

      setNotice('Check your email for the secure client-portal link. Access appears only when the firm has granted this address a matter.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The client login service is unavailable.');
    } finally {
      setSendingLink(false);
    }
  }

  return (
    <form onSubmit={submitPassword} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="portal-email">Email used by the law office</Label>
        <Input
          id="portal-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="portal-password">Password</Label>
        <Input
          id="portal-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="border border-primary/30 bg-primary/10 p-3 text-sm text-foreground" role="status">
          {notice}
        </div>
      ) : null}
      <Button type="submit" className="h-11 w-full rounded-none" disabled={submittingPassword || sendingLink}>
        {submittingPassword ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LockKeyhole className="mr-2 h-4 w-4" />}
        Sign in with password
      </Button>
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full rounded-none"
        onClick={sendSecureLink}
        disabled={submittingPassword || sendingLink}
      >
        {sendingLink ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MailCheck className="mr-2 h-4 w-4" />}
        Email my secure access link
      </Button>
      <p className="text-xs leading-5 text-muted-foreground">
        Signing in does not create access by itself. The portal displays only matters explicitly granted to this verified email address.
      </p>
    </form>
  );
}
