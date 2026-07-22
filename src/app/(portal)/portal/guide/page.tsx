import { PilotRoleGuideDocument } from '@/components/pilot/PilotRoleGuideDocument';
import { requirePortalContext } from '@/lib/auth/portal';
import { getPilotRoleGuide } from '@/lib/pilot/role-guides';

export const dynamic = 'force-dynamic';

export default async function ClientPilotGuidePage() {
  const context = await requirePortalContext();
  const guide = getPilotRoleGuide('client_portal');
  const buildSha = process.env.VERCEL_GIT_COMMIT_SHA ?? 'local-build';

  return (
    <div className="container">
      <PilotRoleGuideDocument
        guide={guide}
        signedInAs={context.userEmail ?? 'Verified client'}
        firmName="Batalla & Associates"
        buildSha={buildSha}
        backHref="/portal"
      />
    </div>
  );
}
