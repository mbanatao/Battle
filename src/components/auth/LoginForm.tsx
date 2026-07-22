'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, LockKeyhole, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { sanitizeOfficeDestination, shouldChallengeMfa } from '@/lib/auth/mfa';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(
    searchParams.get('error') === 'auth_callback' ? 'That secure email link could not be completed. Request a new one.' : null,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sendingLink, setSendingLink] = useState(false);

  const destination = sanitizeOfficeDestination(searchParams.get('next'));

  async function continueAfterFirstFactor() {
    const supabase = createClient();
    const assurance = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

    if (assurance.error) {
      throw new Error('The account security level could not be verified.');
    }

    if (shouldChallengeMfa(assurance.data)) {
      router.replace(`/login/mfa?next=${encodeURIComponent(destination)}`);
    } else {
      router.replace(destination);
    }

    router.refresh();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get('password') ?? '');

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });

      if (authError) {
        setError('The email or password was not accepted.');
        return;
      }

      await continueAfterFirstFactor();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The login service is unavailable.');
    } finally {
      setSubmitting(false);
    }
  }

  async function sendSecureLink() {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError('Enter the office email that received the invitation.');
      return;
    }

    setError(null);
    setNotice(null);
    setSendingLink(true);

    try {
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      callbackUrl.searchParams.set('next', destination);
      const supabase = createClient();
      const { error: linkError } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: callbackUrl.toString(),
        },
      });

      if (linkError) {
        setError('The secure email link could not be sent. Confirm the address and try again.');
        return;
      }

      setNotice('Check that email for a secure sign-in link. Enrolled accounts will still require their authenticator code.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The login service is unavailable.');
    } finally {
      setSendingLink(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">Office email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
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
      <Button type="submit" className="h-11 w-full rounded-none" disabled={submitting || sendingLink}>
        {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LockKeyhole className="mr-2 h-4 w-4" />}
        Sign in with password
      </Button>
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full rounded-none"
        onClick={sendSecureLink}
        disabled={submitting || sendingLink}
      >
        {sendingLink ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
        Email me a secure sign-in link
      </Button>
      <p className="text-xs leading-5 text-muted-foreground">
        Accounts and roles are provisioned by the firm. New invited users may activate access with the secure email link.
        Privileged office accounts must enroll an individual authenticator before real client information is introduced.
      </p>
    </form>
  );
}
