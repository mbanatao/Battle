import { describe, expect, it } from 'vitest';
import { getPilotRoleGuide } from '@/lib/pilot/role-guides';

describe('pilot role guides', () => {
  it('keeps the managing lawyer guide centered on final authority', () => {
    const guide = getPilotRoleGuide('executive_command_center');

    expect(guide.label).toBe('Atty. Batalla Pilot Guide');
    expect(guide.authority).toContain('final legal decision');
    expect(guide.authority).toContain('separately attributed');
  });

  it('keeps Dan in an attributed recommendation role', () => {
    const guide = getPilotRoleGuide('dan_desk');

    expect(guide.authority).toContain('may not record');
    expect(guide.steps.some((step) => step.title.includes('recommendation'))).toBe(true);
    expect(guide.stopRules.some((rule) => rule.trigger.includes('final decision'))).toBe(true);
  });

  it('gives the secretary call-handling and paper-first stop rules', () => {
    const guide = getPilotRoleGuide('secretary_quick_desk');

    expect(guide.steps.map((step) => step.title)).toEqual([
      'Choose the physical task first',
      'Confirm identity and reference',
      'Use Calls for messages and callbacks',
      'Use Find Folder for custody',
      'Use Scan and File for documents',
      'Hand off legal decisions',
    ]);
    expect(guide.stopRules.some((rule) => rule.trigger.includes('urgent legal advice'))).toBe(true);
    expect(guide.stopRules.some((rule) => rule.trigger.includes('do not match'))).toBe(true);
    expect(guide.stopRules.some((rule) => rule.trigger.includes('quarantined'))).toBe(true);
    expect(guide.observationTasks.some((task) => task.task.includes('incoming call'))).toBe(true);
    expect(guide.observationTasks.some((task) => task.task.includes('callback completed'))).toBe(true);
  });

  it('keeps the client guide portal-only', () => {
    const guide = getPilotRoleGuide('client_portal');

    expect(guide.authority).toContain('explicitly granted');
    expect(guide.authority).toContain('Internal notes');
    expect(guide.observationTasks.some((task) => task.task.includes('internal dashboard'))).toBe(true);
  });
});
