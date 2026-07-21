export type PhysicalFolderStatus =
  | 'in_storage'
  | 'checked_out'
  | 'missing'
  | 'archived';

export type PhysicalFolderMovementAction =
  | 'relocated'
  | 'checked_out'
  | 'returned'
  | 'marked_missing'
  | 'found'
  | 'archived';

const allowedActions: Record<PhysicalFolderStatus, PhysicalFolderMovementAction[]> = {
  in_storage: ['relocated', 'checked_out', 'marked_missing', 'archived'],
  checked_out: ['returned', 'marked_missing'],
  missing: ['found'],
  archived: [],
};

export function allowedPhysicalFolderActions(
  status: PhysicalFolderStatus,
): PhysicalFolderMovementAction[] {
  return [...allowedActions[status]];
}

export function physicalFolderMovementAllowed(
  status: PhysicalFolderStatus,
  action: PhysicalFolderMovementAction,
): boolean {
  return allowedActions[status].includes(action);
}

export function formatPhysicalFolderStatus(status: PhysicalFolderStatus): string {
  return status
    .split('_')
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(' ');
}

export function formatPhysicalFolderLocation({
  cabinet,
  drawer,
  shelf,
}: {
  cabinet: string;
  drawer?: string | null;
  shelf?: string | null;
}): string {
  return [cabinet, drawer, shelf].filter(Boolean).join(' · ');
}

export const physicalFolderActionLabels: Record<PhysicalFolderMovementAction, string> = {
  relocated: 'Move to another cabinet or drawer',
  checked_out: 'Check out to a person',
  returned: 'Return to storage',
  marked_missing: 'Mark as missing',
  found: 'Mark as found and return to storage',
  archived: 'Archive this folder',
};
