'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, UserRoundPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { MembershipRole, WorkspaceProfile } from '@/types/domain';

const roleOptions: Array<{ value: MembershipRole; label: string }> = [
  { value: 'firm_admin', label: 'Firm administrator' },
  { value: 'managing_partner', label: 'Managing partner' },
  { value: 'partner', label: 'Partner / attorney' },
  { value: 'associate', label: 'Associate attorney' },
  { value: 'paralegal', label: 'Paralegal' },
  { value: 'legal_secretary', label: 'Legal secretary' },
  { value: 'billing', label: 'Billing staff' },
  { value: 'external_collaborator', label: 'External collaborator' },
];

function defaultWorkspace(role: MembershipRole): WorkspaceProfile {
  if (role === 'firm_admin' || role === 'managing_partner') {
    return 'executive_command_center';
  }

  if (role === 'legal_secretary') {
    return 'secretary_quick_desk';
  }

  return 'role_default';
}

function workspaceOptions(role: MembershipRole): Array<{ value: WorkspaceProfile; label: string }> {
  const options: Array<{ value: WorkspaceProfile; label: string }> = [
    { value: 'role_default', label: 'Standard office workspace' },
  ];

  if (['firm_admin', 'managing_partner', 'partner'].includes(role)) {
    options.push({ value: 'executive_command_center', label: 'Executive Command Center' });
  }

  if (role === 'associate') {
    options.push({ value: 'dan_desk', label: "Dan's Desk" });
  }

  if (role === 'legal_secretary') {
    options.push({ value: 'secretary_quick_desk', label: 'Secretary Quick Desk' });
  }

  return options;
}

export function TeamInvitationForm({ firmId, userId }: { firmId: string; userId: string }) {
  const router = useRouter();
  const [role, setRole] = useState<MembershipRole>('associate');
  const [workspace, setWorkspace] = useState<WorkspaceProfile>('role_default');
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
    const email = String(formData.get('email') ?? '').trim().toLowerCase();
    const displayName = String(formData.get('displayName') ?? '').trim();

    try {
      const supabase = createClient();
      const { error: invitationError } = await supabase.from('firm_invitations').insert({
        firm_id: firmId,
        email,
        display_name: displayName || null,
        role,
        workspace_profile: workspace,
        invited_by: userId,
      });

      if (invitationError) {
        setError(
          invitationError.code === '23505'
            ? 'There is already a pending invitation for this email.'
            : 'The invitation could not be saved. Partner and administrative invitations require an MFA-verified session.',
        );
        return;
      }

      const callbackUrl = new URL('/auth/callback', window.location.origin);
      callbackUrl.searchParams.set('next', '/dashboard');
      const { error: emailError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: callbackUrl.toString(),
        },
      });

      form.reset();
      setRole('associate');
      setWorkspace('role_default');
      setNotice(
        emailError
          ? 'The role invitation was saved, but the email provider did not send the activation link. The user can request a secure link from the office login page.'
          : 'Invitation saved and a secure activation link was sent.',
      );
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The invitation service is unavailable.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 border border-border bg-card p-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Add office user</p>
        <h2 className="mt-3 text-xl font-semibold">Invite an attorney or staff member</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The verified invitation email determines the role. A new account receives no office access until that exact address signs in.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="team-display-name">Display name</Label>
          <Input id="team-display-name" name="displayName" maxLength={160} placeholder="Atty. Juan Dela Cruz" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="team-email">Office email</Label>
          <Input id="team-email" name="email" type="email" autoComplete="off" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="team-role">Role</Label>
          <select
            id="team-role"
            value={role}
            onChange={(event) => {
              const nextRole = event.target.value as MembershipRole;
              setRole(nextRole);
              setWorkspace(defaultWorkspace(nextRole));
            }}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {roleOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="team-workspace">Home panel</Label>
          <select
            id="team-workspace"
            value={workspace}
            onChange={(event) => setWorkspace(event.target.value as WorkspaceProfile)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {workspaceOptions(role).map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>

      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      {notice ? <p className="border border-primary/30 bg-primary/10 p-3 text-sm" role="status">{notice}</p> : null}

      <Button type="submit" disabled={busy}>
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserRoundPlus className="mr-2 h-4 w-4" />}
        Save invitation and send link
      </Button>
    </form>
  );
}
