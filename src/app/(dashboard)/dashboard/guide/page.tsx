import { PilotRoleGuideDocument } from '@/components/pilot/PilotRoleGuideDocument';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { resolveWorkspaceKind } from '@/lib/dashboard/workspace';
import { getPilotRoleGuide } from '@/lib/pilot/role-guides';

export const dynamic = 'force-dynamic';

export default async function OfficePilotGuidePage() {
  const context = await requireFirmContext();
  const workspace = resolveWorkspaceKind(
    context.membership.role,
    context.membership.workspace_profile,
  );
  const guide = getPilotRoleGuide(workspace);
  const signedInAs =
    context.profile.display_name || context.userEmail || 'Authenticated office user';
  const buildSha = process.env.VERCEL_GIT_COMMIT_SHA ?? 'local-build';

  return (
    <PilotRoleGuideDocument
      guide={guide}
      signedInAs={signedInAs}
      firmName={context.firm.name}
      buildSha={buildSha}
      backHref="/dashboard"
    />
  );
}
