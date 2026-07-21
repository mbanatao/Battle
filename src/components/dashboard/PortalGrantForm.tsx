'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface MatterOption {
  id: string;
  matter_number: string;
  title: string;
}

export function PortalGrantForm({
  firmId,
  userId,
  matters,
}: {
  firmId: string;
  userId: string;
  matters: MatterOption[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const matterId = String(formData.get('matterId') ?? '');
    const email = String(formData.get('email') ?? '').trim().toLowerCase();
    const displayName = String(formData.get('displayName') ?? '').trim();

    try {
      const supabase = createClient();
      const { error: grantError } = await supabase.from('portal_access_grants').insert({
        firm_id: firmId,
        matter_id: matterId,
        email,
        display_name: displayName || null,
        granted_by: userId,
      });

      if (grantError) {
        setError(
          grantError.code === '23505'
            ? 'This email already has pending or active access to that matter.'
            : 'The portal grant could not be saved. Only the matter manager can approve access.',
        );
        return;
      }

      const callbackUrl = new URL('/auth/callback', window.location.origin);
      callbackUrl.searchParams.set('next', '/portal');
      const { error: emailError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: callbackUrl.toString(),
        },
      });

      form.reset();
      setNotice(
        emailError
          ? 'Matter access was approved, but the email link could not be sent. The client can request a link from the portal login page.'
          : 'Matter access was approved and a secure client link was sent.',
      );
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The client portal service is unavailable.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 border border-border bg-card p-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Grant client access</p>
        <h2 className="mt-3 text-xl font-semibold">Share one matter portal</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The client receives only a safe matter card and its secure message thread. Internal records remain inaccessible.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="portal-matter">Matter</Label>
        <select
          id="portal-matter"
          name="matterId"
          required
          defaultValue=""
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="" disabled>Select a matter</option>
          {matters.map((matter) => (
            <option key={matter.id} value={matter.id}>
              {matter.matter_number} — {matter.title}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="portal-client-name">Client name</Label>
          <Input id="portal-client-name" name="displayName" maxLength={160} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="portal-client-email">Approved email</Label>
          <Input id="portal-client-email" name="email" type="email" autoComplete="off" required />
        </div>
      </div>

      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      {notice ? <p className="border border-primary/30 bg-primary/10 p-3 text-sm" role="status">{notice}</p> : null}

      <Button type="submit" disabled={busy || matters.length === 0}>
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
        Approve access and send link
      </Button>
    </form>
  );
}
