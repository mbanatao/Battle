'use client';

import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  LockKeyhole,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  shouldChallengeMfa,
  validateRotatedPassword,
  type AuthenticatorLevel,
} from '@/lib/auth/mfa';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { MembershipRole } from '@/types/domain';

export interface MfaFactorSummary {
  id: string;
  friendlyName: string | null;
  status: string;
  createdAt: string;
}

interface EnrollmentState {
  factorId: string;
  qrCode: string;
  secret: string;
}

export function AccountSecurityPanel({
  email,
  role,
  privileged,
  initialFactors,
  initialCurrentLevel,
  initialNextLevel,
  required,
}: {
  email: string | null;
  role: MembershipRole;
  privileged: boolean;
  initialFactors: MfaFactorSummary[];
  initialCurrentLevel: AuthenticatorLevel;
  initialNextLevel: AuthenticatorLevel;
  required: boolean;
}) {
  const router = useRouter();
  const [factors, setFactors] = useState(initialFactors);
  const [currentLevel, setCurrentLevel] = useState(initialCurrentLevel);
  const [nextLevel, setNextLevel] = useState(initialNextLevel);
  const [enrollment, setEnrollment] = useState<EnrollmentState | null>(null);
  const [enrollmentCode, setEnrollmentCode] = useState('');
  const [challengeCode, setChallengeCode] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const verifiedFactors = factors.filter((factor) => factor.status === 'verified');
  const challengeRequired = shouldChallengeMfa({ currentLevel, nextLevel });

  async function refreshSecurityState() {
    const supabase = createClient();
    const [factorResult, assuranceResult] = await Promise.all([
      supabase.auth.mfa.listFactors(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);

    if (factorResult.error || assuranceResult.error) {
      throw new Error('The latest account security state could not be loaded.');
    }

    setFactors(
      factorResult.data.totp.map((factor) => ({
        id: factor.id,
        friendlyName: factor.friendly_name ?? null,
        status: factor.status,
        createdAt: factor.created_at,
      })),
    );
    setCurrentLevel(assuranceResult.data.currentLevel);
    setNextLevel(assuranceResult.data.nextLevel);
    router.refresh();
  }

  async function startEnrollment() {
    setBusyAction('enroll');
    setError(null);
    setNotice(null);

    try {
      const supabase = createClient();
      const result = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: `BatallaOS authenticator ${verifiedFactors.length + 1}`,
      });

      if (result.error) {
        setError('A new authenticator could not be started. Remove an abandoned factor or try again.');
        return;
      }

      setEnrollment({
        factorId: result.data.id,
        qrCode: result.data.totp.qr_code,
        secret: result.data.totp.secret,
      });
      setEnrollmentCode('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The MFA service is unavailable.');
    } finally {
      setBusyAction(null);
    }
  }

  async function verifyEnrollment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!enrollment) return;

    setBusyAction('verify-enrollment');
    setError(null);
    setNotice(null);

    try {
      const supabase = createClient();
      const result = await supabase.auth.mfa.challengeAndVerify({
        factorId: enrollment.factorId,
        code: enrollmentCode.trim(),
      });

      if (result.error) {
        setError('That code was not accepted. Wait for a new six-digit code and try again.');
        return;
      }

      setEnrollment(null);
      setEnrollmentCode('');
      await refreshSecurityState();
      setNotice('Authenticator enrollment completed. This session is now MFA verified.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The authenticator could not be verified.');
    } finally {
      setBusyAction(null);
    }
  }

  async function cancelEnrollment() {
    if (!enrollment) return;

    setBusyAction('cancel-enrollment');
    setError(null);

    try {
      const supabase = createClient();
      const result = await supabase.auth.mfa.unenroll({ factorId: enrollment.factorId });

      if (result.error) {
        setError('The unfinished authenticator enrollment could not be removed.');
        return;
      }

      setEnrollment(null);
      setEnrollmentCode('');
      await refreshSecurityState();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The enrollment could not be cancelled.');
    } finally {
      setBusyAction(null);
    }
  }

  async function verifyExistingFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const factor = verifiedFactors[0];

    if (!factor) {
      setError('Enroll an authenticator before requesting an MFA-verified session.');
      return;
    }

    setBusyAction('challenge');
    setError(null);
    setNotice(null);

    try {
      const supabase = createClient();
      const result = await supabase.auth.mfa.challengeAndVerify({
        factorId: factor.id,
        code: challengeCode.trim(),
      });

      if (result.error) {
        setError('That code was not accepted. Wait for a new six-digit code and try again.');
        return;
      }

      setChallengeCode('');
      await refreshSecurityState();
      setNotice('This office session is now verified at AAL2.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The MFA challenge could not be completed.');
    } finally {
      setBusyAction(null);
    }
  }

  async function removeFactor(factorId: string) {
    setBusyAction(`remove-${factorId}`);
    setError(null);
    setNotice(null);

    try {
      const supabase = createClient();
      const result = await supabase.auth.mfa.unenroll({ factorId });

      if (result.error) {
        setError(
          currentLevel === 'aal2'
            ? 'The authenticator could not be removed.'
            : 'Verify this session with MFA before removing a verified authenticator.',
        );
        return;
      }

      await supabase.auth.refreshSession();
      await refreshSecurityState();
      setNotice('Authenticator removed. Enroll a replacement immediately if this is a privileged account.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The authenticator could not be removed.');
    } finally {
      setBusyAction(null);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const password = String(formData.get('newPassword') ?? '');
    const confirmation = String(formData.get('confirmPassword') ?? '');
    const passwordError = validateRotatedPassword(password);

    setError(null);
    setNotice(null);

    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmation) {
      setError('The new password and confirmation do not match.');
      return;
    }

    setBusyAction('password');

    try {
      const supabase = createClient();
      const result = await supabase.auth.updateUser({ password });

      if (result.error) {
        setError('The password could not be changed. Sign in again and retry.');
        return;
      }

      form.reset();
      setNotice('Password changed. Do not reuse the shared pilot password or another person’s credential.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The password service is unavailable.');
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-6">
      {(required || privileged) && (verifiedFactors.length === 0 || currentLevel !== 'aal2') ? (
        <section className="border-2 border-amber-500 bg-amber-50 p-5 text-amber-950">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-semibold">Multi-factor security is required for this office role</h2>
              <p className="mt-2 text-sm leading-6">
                Enroll an authenticator and verify this session before sensitive administration or any real client information is introduced.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive" role="alert">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="border border-emerald-400 bg-emerald-50 p-4 text-sm text-emerald-900" role="status">
          {notice}
        </div>
      ) : null}

      <section className="border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Office account</p>
            <h2 className="mt-3 text-xl font-semibold">Current protection</h2>
            <p className="mt-2 text-sm text-muted-foreground">{email ?? 'Authenticated office account'} · {role.replaceAll('_', ' ')}</p>
          </div>
          <div className="flex items-center gap-2 border border-border bg-background px-3 py-2 text-sm font-semibold">
            {currentLevel === 'aal2' ? (
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            ) : (
              <LockKeyhole className="h-4 w-4 text-amber-600" aria-hidden="true" />
            )}
            {currentLevel === 'aal2' ? 'AAL2 verified' : 'AAL1 session'}
          </div>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <SecurityStat label="Verified authenticators" value={verifiedFactors.length} />
          <SecurityStat label="Current session" value={currentLevel ?? 'unknown'} />
          <SecurityStat label="Highest available" value={nextLevel ?? 'unknown'} />
        </div>
      </section>

      {challengeRequired && verifiedFactors.length > 0 ? (
        <section className="border border-border bg-card p-5 md:p-6">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-1 h-5 w-5 text-secondary" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-semibold">Verify this session</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                An authenticator is enrolled, but this browser session has completed only the first sign-in factor.
              </p>
            </div>
          </div>
          <form onSubmit={verifyExistingFactor} className="mt-5 flex max-w-md flex-col gap-3 sm:flex-row">
            <Input
              aria-label="Existing authenticator code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={challengeCode}
              onChange={(event) => setChallengeCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Six-digit code"
              required
            />
            <Button type="submit" disabled={busyAction !== null || challengeCode.length !== 6}>
              {busyAction === 'challenge' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Verify
            </Button>
          </form>
        </section>
      ) : null}

      <section className="border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Authenticator app</p>
            <h2 className="mt-3 text-xl font-semibold">Multi-factor authentication</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Use a TOTP authenticator app. Every person must enroll their own device; do not share QR codes, setup secrets or six-digit codes.
            </p>
          </div>
          {!enrollment ? (
            <Button type="button" onClick={startEnrollment} disabled={busyAction !== null}>
              {busyAction === 'enroll' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Smartphone className="mr-2 h-4 w-4" />}
              Enroll authenticator
            </Button>
          ) : null}
        </div>

        {enrollment ? (
          <div className="mt-6 grid gap-6 border border-primary/30 bg-primary/5 p-5 lg:grid-cols-[260px_1fr]">
            <div className="bg-white p-4">
              {/* Supabase returns a data URL containing the TOTP QR code. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={enrollment.qrCode} alt="Authenticator enrollment QR code" className="h-auto w-full" />
            </div>
            <div>
              <h3 className="font-semibold">1. Scan this code with your authenticator app</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Keep the setup secret private. It grants the ability to generate future sign-in codes.
              </p>
              <div className="mt-4 overflow-x-auto border border-border bg-background p-3 font-mono text-xs">
                {enrollment.secret}
              </div>
              <form onSubmit={verifyEnrollment} className="mt-5 space-y-3">
                <Label htmlFor="enrollment-code">2. Enter the current six-digit code</Label>
                <div className="flex max-w-md flex-col gap-3 sm:flex-row">
                  <Input
                    id="enrollment-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={enrollmentCode}
                    onChange={(event) => setEnrollmentCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    required
                  />
                  <Button type="submit" disabled={busyAction !== null || enrollmentCode.length !== 6}>
                    {busyAction === 'verify-enrollment' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                    Enable MFA
                  </Button>
                  <Button type="button" variant="outline" onClick={cancelEnrollment} disabled={busyAction !== null}>
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>
        ) : null}

        {verifiedFactors.length > 0 ? (
          <div className="mt-6 divide-y divide-border border border-border">
            {verifiedFactors.map((factor, index) => (
              <article key={factor.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-semibold">{factor.friendlyName ?? `Authenticator ${index + 1}`}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Verified · enrolled {new Date(factor.createdAt).toLocaleDateString('en-PH')}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => removeFactor(factor.id)}
                  disabled={busyAction !== null}
                >
                  {busyAction === `remove-${factor.id}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                  Remove
                </Button>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-6 border border-dashed border-border p-4 text-sm text-muted-foreground">
            No verified authenticator is enrolled yet.
          </p>
        )}
      </section>

      <section className="border border-border bg-card p-5 md:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Credential rotation</p>
        <h2 className="mt-3 text-xl font-semibold">Change office password</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Use an individual password with at least 14 characters, including uppercase, lowercase, a number and a symbol. Do not reuse the shared pilot credential.
        </p>
        <form onSubmit={changePassword} className="mt-5 grid max-w-2xl gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <Input id="new-password" name="newPassword" type="password" autoComplete="new-password" minLength={14} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <Input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" minLength={14} required />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" disabled={busyAction !== null}>
              {busyAction === 'password' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LockKeyhole className="mr-2 h-4 w-4" />}
              Change password
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function SecurityStat({ label, value }: { label: string; value: string | number }) {
  return (
    <article className="border border-border bg-background p-4">
      <p className="text-lg font-semibold">{value}</p>
      <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
    </article>
  );
}
