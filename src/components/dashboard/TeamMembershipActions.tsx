'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, RotateCcw, UserRoundX } from 'lucide-react';
import { changeTeamMembershipStatus } from '@/app/actions/team-membership-actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function TeamMembershipActions({
  membershipId,
  status,
  isCurrentUser,
}: {
  membershipId: string;
  status: 'active' | 'invited' | 'disabled';
  isCurrentUser: boolean;
}) {
  const router = useRouter();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [requiresMfa, setRequiresMfa] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setWarning(null);
    setRequiresMfa(false);

    try {
      const result = await changeTeamMembershipStatus({
        membershipId,
        action: status === 'disabled' ? 'restore' : 'disable',
        reason,
      });

      setMessage(result.message);

      if (!result.ok) {
        setRequiresMfa('requiresMfa' in result && Boolean(result.requiresMfa));
        return;
      }

      setWarning(result.warning);
      setReason('');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  if (isCurrentUser) {
    return <p className="text-xs text-muted-foreground">Use another active administrator for offboarding.</p>;
  }

  const restoring = status === 'disabled';

  return (
    <form onSubmit={submit} className="space-y-2 md:min-w-72">
      <Input
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        minLength={5}
        maxLength={500}
        placeholder={restoring ? 'Reason for restoring access' : 'Reason for suspending access'}
        aria-label={restoring ? 'Reason for restoring access' : 'Reason for suspending access'}
        required
      />
      <Button
        type="submit"
        size="sm"
        variant={restoring ? 'outline' : 'destructive'}
        disabled={busy || reason.trim().length < 5}
      >
        {busy ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : restoring ? (
          <RotateCcw className="mr-2 h-4 w-4" />
        ) : (
          <UserRoundX className="mr-2 h-4 w-4" />
        )}
        {restoring ? 'Restore office access' : 'Disable office access'}
      </Button>
      {message ? <p className="text-xs leading-5 text-muted-foreground" role="status">{message}</p> : null}
      {warning ? <p className="text-xs leading-5 text-amber-700" role="alert">{warning}</p> : null}
      {requiresMfa ? (
        <Link href="/dashboard/account/security?required=1" className="block text-xs font-semibold text-primary hover:underline">
          Verify this session with MFA
        </Link>
      ) : null}
    </form>
  );
}
