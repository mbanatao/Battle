import type { MembershipRole } from '@/types/domain';
import type { WorkspaceAction } from '@/lib/dashboard/workspace';

/**
 * Presentation mode governs whether the interface is shown as the firm-facing
 * PILOT (only working office workflows) or the administrator/developer ROADMAP
 * (which also surfaces planned-but-unbuilt capabilities so the team can track
 * delivery).
 *
 * Global non-negotiable (docs/PROJECT_STATE.md, docs/31): normal office users
 * must never see "Next slice", "Coming soon", disabled future modules, fake
 * integrations, empty modules, developer labels or dead navigation. Pilot mode
 * removes those items — it does not merely dim them with CSS.
 */
export type PresentationMode = 'pilot' | 'roadmap';

/**
 * Lifecycle status of a navigable capability.
 * - `live`     — implemented, authorized and usable now.
 * - `roadmap`  — planned but not usable; shown only in roadmap mode.
 * - `retired`  — never shown in either mode.
 */
export type CapabilityStatus = 'live' | 'roadmap' | 'retired';

/** Roles allowed to switch into roadmap mode when the flag is enabled. */
const ROADMAP_VIEWER_ROLES: readonly MembershipRole[] = [
  'firm_admin',
  'managing_partner',
];

/**
 * Whether the environment opts a session into roadmap mode. Defaults to the
 * firm-facing pilot. Roadmap mode is a deliberate, server-controlled choice —
 * never the default, and never client-toggleable.
 */
export function roadmapModeFlagEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.BATALLA_ROADMAP_MODE === '1';
}

/**
 * Resolve the effective presentation mode. Roadmap mode requires BOTH an
 * administrator/managing role AND the server flag. Everyone else — and every
 * default — gets the clean firm pilot.
 */
export function resolvePresentationMode(input: {
  role: MembershipRole;
  roadmapFlagEnabled?: boolean;
}): PresentationMode {
  const flag = input.roadmapFlagEnabled ?? roadmapModeFlagEnabled();
  if (flag && ROADMAP_VIEWER_ROLES.includes(input.role)) {
    return 'roadmap';
  }
  return 'pilot';
}

/** Map a workspace action's availability to a capability status. */
export function workspaceActionStatus(action: WorkspaceAction): CapabilityStatus {
  if (action.availability === 'available' && action.href) {
    return 'live';
  }
  return 'roadmap';
}

/**
 * True when a capability of the given status should be rendered at all in the
 * given mode. Pilot shows only `live`; roadmap also shows `roadmap`; `retired`
 * is never shown.
 */
export function isCapabilityVisible(
  status: CapabilityStatus,
  mode: PresentationMode,
): boolean {
  if (status === 'retired') return false;
  if (status === 'live') return true;
  return mode === 'roadmap';
}

/**
 * Filter workspace actions for the given mode. In pilot mode the result never
 * contains dead/`next_slice` entries; in roadmap mode planned entries survive
 * so administrators can still see what is coming.
 */
export function filterWorkspaceActions(
  actions: WorkspaceAction[],
  mode: PresentationMode,
): WorkspaceAction[] {
  return actions.filter((action) =>
    isCapabilityVisible(workspaceActionStatus(action), mode),
  );
}
