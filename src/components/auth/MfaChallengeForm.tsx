'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { sanitizeOfficeDestination } from '@/lib/auth/mfa';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function MfaChallengeForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const destination = sanitizeOfficeDestination(searchParams.get('next'));
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const supabase = createClient();
      const factors = await supabase.auth.mfa.listFactors();

      if (factors.error) {
        setError('The authenticator factor could not be loaded. Sign in again and retry.');
        return;
      }

      const factor = factors.data.totp.find((item) => item.status === 'verified') ?? factors.data.totp[0];

      if (!factor) {
        setError('No authenticator factor is enrolled for this account. Open Account Security to enroll one.');
        return;
      }

      const verification = await supabase.auth.mfa.challengeAndVerify({
        factorId: factor.id,
        code: code.trim(),
      });

      if (verification.error) {
        setError('That authenticator code was not accepted. Wait for a new code and try again.');
        return;
      }

      router.replace(destination);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The MFA service is unavailable.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="mfa-code">Authenticator code</Label>
        <Input
          id="mfa-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="123456"
          required
        />
        <p className="text-xs leading-5 text-muted-foreground">
          Enter the current six-digit code from the authenticator app enrolled for this office account.
        </p>
      </div>

      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {error}
        </div>
      ) : null}

      <Button type="submit" className="h-11 w-full rounded-none" disabled={busy || code.length !== 6}>
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
        Verify and continue
      </Button>

      <Link
        href="/dashboard/account/security?required=1"
        className="block text-center text-sm text-muted-foreground hover:text-foreground"
      >
        Enroll or manage an authenticator
      </Link>
    </form>
  );
}
