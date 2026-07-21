'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Mail, UserRoundX } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

export function TeamInvitationActions({ invitationId, email }: { invitationId: string; email: string }) {
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<'resend' | 'revoke' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function resend() {
    setBusyAction('resend');
    setMessage(null);

    try {
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      callbackUrl.searchParams.set('next', '/dashboard');
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: callbackUrl.toString(),
        },
      });
      setMessage(error ? 'The activation email could not be sent.' : 'A new activation link was sent.');
    } finally {
      setBusyAction(null);
    }
  }

  async function revoke() {
    setBusyAction('revoke');
    setMessage(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('firm_invitations')
        .update({ status: 'revoked' })
        .eq('id', invitationId)
        .eq('status', 'pending');

      if (error) {
        setMessage('The invitation could not be revoked.');
        return;
      }

      router.refresh();
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={resend} disabled={busyAction !== null}>
          {busyAction === 'resend' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
          Resend link
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={revoke} disabled={busyAction !== null}>
          {busyAction === 'revoke' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserRoundX className="mr-2 h-4 w-4" />}
          Revoke
        </Button>
      </div>
      {message ? <p className="text-xs text-muted-foreground" role="status">{message}</p> : null}
    </div>
  );
}
