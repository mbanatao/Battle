import { describe, expect, it } from 'vitest';
import type { WorkspaceAction } from '@/lib/dashboard/workspace';
import {
  filterWorkspaceActions,
  isCapabilityVisible,
  resolvePresentationMode,
  roadmapModeFlagEnabled,
  workspaceActionStatus,
} from '@/lib/pilot/capability-registry';

const liveAction: WorkspaceAction = {
  key: 'calls',
  label: 'Calls',
  description: 'Guided call log.',
  icon: 'calls',
  href: '/dashboard/calls',
  availability: 'available',
};

const plannedAction: WorkspaceAction = {
  key: 'print',
  label: 'Print',
  description: 'Complete packet.',
  icon: 'print',
  href: null,
  availability: 'next_slice',
};

describe('capability registry', () => {
  it('classifies available-with-href actions as live and others as roadmap', () => {
    expect(workspaceActionStatus(liveAction)).toBe('live');
    expect(workspaceActionStatus(plannedAction)).toBe('roadmap');
    // An "available" action with no destination is not truly usable.
    expect(
      workspaceActionStatus({ ...liveAction, href: null }),
    ).toBe('roadmap');
  });

  it('shows live everywhere, roadmap only in roadmap mode, retired nowhere', () => {
    expect(isCapabilityVisible('live', 'pilot')).toBe(true);
    expect(isCapabilityVisible('live', 'roadmap')).toBe(true);
    expect(isCapabilityVisible('roadmap', 'pilot')).toBe(false);
    expect(isCapabilityVisible('roadmap', 'roadmap')).toBe(true);
    expect(isCapabilityVisible('retired', 'pilot')).toBe(false);
    expect(isCapabilityVisible('retired', 'roadmap')).toBe(false);
  });

  it('strips dead navigation in pilot mode but keeps it in roadmap mode', () => {
    const actions = [liveAction, plannedAction];
    const pilot = filterWorkspaceActions(actions, 'pilot');
    expect(pilot.map((a) => a.key)).toEqual(['calls']);

    const roadmap = filterWorkspaceActions(actions, 'roadmap');
    expect(roadmap.map((a) => a.key)).toEqual(['calls', 'print']);
  });

  it('defaults everyone to the firm pilot', () => {
    expect(resolvePresentationMode({ role: 'legal_secretary' })).toBe('pilot');
    expect(resolvePresentationMode({ role: 'associate' })).toBe('pilot');
    // Even a managing partner is in pilot mode unless the server flag is on.
    expect(
      resolvePresentationMode({ role: 'managing_partner', roadmapFlagEnabled: false }),
    ).toBe('pilot');
  });

  it('grants roadmap mode only to admin roles with the server flag set', () => {
    expect(
      resolvePresentationMode({ role: 'managing_partner', roadmapFlagEnabled: true }),
    ).toBe('roadmap');
    expect(
      resolvePresentationMode({ role: 'firm_admin', roadmapFlagEnabled: true }),
    ).toBe('roadmap');
    // A non-admin never gets roadmap mode even if the flag is set.
    expect(
      resolvePresentationMode({ role: 'legal_secretary', roadmapFlagEnabled: true }),
    ).toBe('pilot');
    expect(
      resolvePresentationMode({ role: 'associate', roadmapFlagEnabled: true }),
    ).toBe('pilot');
  });

  it('reads the roadmap flag only from an explicit opt-in value', () => {
    expect(roadmapModeFlagEnabled({})).toBe(false);
    expect(roadmapModeFlagEnabled({ BATALLA_ROADMAP_MODE: '0' })).toBe(false);
    expect(roadmapModeFlagEnabled({ BATALLA_ROADMAP_MODE: '1' })).toBe(true);
  });
});
