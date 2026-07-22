import type { MembershipRole } from '@/types/domain';

export type AuthenticatorLevel = 'aal1' | 'aal2' | null;

export interface AuthenticatorAssuranceState {
  currentLevel: AuthenticatorLevel;
  nextLevel: AuthenticatorLevel;
}

const privilegedOfficeRoles: ReadonlySet<MembershipRole> = new Set([
  'firm_admin',
  'managing_partner',
  'partner',
]);

export function requiresPrivilegedMfa(role: MembershipRole): boolean {
  return privilegedOfficeRoles.has(role);
}

export function shouldChallengeMfa(state: AuthenticatorAssuranceState | null | undefined): boolean {
  return state?.currentLevel !== 'aal2' && state?.nextLevel === 'aal2';
}

export function sanitizeOfficeDestination(value: string | null | undefined): string {
  if (!value || !value.startsWith('/dashboard') || value.startsWith('//') || value.includes('\\')) {
    return '/dashboard';
  }

  return value;
}

export function validateRotatedPassword(password: string): string | null {
  if (password.length < 14) {
    return 'Use at least 14 characters.';
  }

  if (!/[a-z]/.test(password)) {
    return 'Add at least one lowercase letter.';
  }

  if (!/[A-Z]/.test(password)) {
    return 'Add at least one uppercase letter.';
  }

  if (!/[0-9]/.test(password)) {
    return 'Add at least one number.';
  }

  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Add at least one symbol.';
  }

  return null;
}
