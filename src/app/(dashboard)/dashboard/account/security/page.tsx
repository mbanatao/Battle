import { AccountSecurityPanel, type MfaFactorSummary } from '@/components/auth/AccountSecurityPanel';
import { SessionSecurityPanel } from '@/components/auth/SessionSecurityPanel';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { requiresPrivilegedMfa } from '@/lib/auth/mfa';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AccountSecurityPage({
  searchParams,
}: {
  searchParams: Promise<{ required?: string }>;
}) {
  const context = await requireFirmContext();
  const supabase = await createClient();
  const [factorResult, assuranceResult, query] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    searchParams,
  ]);

  if (factorResult.error) {
    throw new Error(`Unable to load enrolled authenticators: ${factorResult.error.message}`);
  }

  if (assuranceResult.error) {
    throw new Error(`Unable to verify the current authentication level: ${assuranceResult.error.message}`);
  }

  const factors: MfaFactorSummary[] = factorResult.data.totp.map((factor) => ({
    id: factor.id,
    friendlyName: factor.friendly_name ?? null,
    status: factor.status,
    createdAt: factor.created_at,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Account Security"
        title="Protect your office login"
        description="Enroll your own authenticator, replace shared credentials and revoke sessions on devices that should no longer have office access."
      />

      <AccountSecurityPanel
        email={context.userEmail}
        role={context.membership.role}
        privileged={requiresPrivilegedMfa(context.membership.role)}
        initialFactors={factors}
        initialCurrentLevel={assuranceResult.data.currentLevel}
        initialNextLevel={assuranceResult.data.nextLevel}
        required={query.required === '1'}
      />

      <SessionSecurityPanel />
    </div>
  );
}
