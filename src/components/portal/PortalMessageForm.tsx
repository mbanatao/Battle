'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Send } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

export function PortalMessageForm({
  grantId,
  userId,
  senderKind,
}: {
  grantId: string;
  userId: string;
  senderKind: 'client' | 'office';
}) {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = body.trim();

    if (!message) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: insertError } = await supabase.from('portal_messages').insert({
        grant_id: grantId,
        sender_user_id: userId,
        sender_kind: senderKind,
        body: message,
      });

      if (insertError) {
        setError('The message could not be saved. Confirm that portal access is still active.');
        return;
      }

      setBody('');
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The secure message service is unavailable.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor={`portal-message-${grantId}`} className="text-sm font-medium">
        {senderKind === 'client' ? 'Message the office' : 'Reply to the client'}
      </label>
      <textarea
        id={`portal-message-${grantId}`}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={4000}
        rows={4}
        required
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        placeholder={senderKind === 'client' ? 'Write a non-urgent message about this matter…' : 'Write the office response…'}
      />
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Messages are retained as an append-only matter record.</p>
        <Button type="submit" disabled={busy || !body.trim()}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
          Send securely
        </Button>
      </div>
    </form>
  );
}
