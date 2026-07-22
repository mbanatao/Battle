import { describe, expect, it } from 'vitest';
import {
  requiresPrivilegedMfa,
  sanitizeOfficeDestination,
  shouldChallengeMfa,
  validateRotatedPassword,
} from '@/lib/auth/mfa';

describe('office MFA security helpers', () => {
  it('requires privileged MFA for firm administration and lawyer leadership roles', () => {
    expect(requiresPrivilegedMfa('firm_admin')).toBe(true);
    expect(requiresPrivilegedMfa('managing_partner')).toBe(true);
    expect(requiresPrivilegedMfa('partner')).toBe(true);
    expect(requiresPrivilegedMfa('associate')).toBe(false);
    expect(requiresPrivilegedMfa('legal_secretary')).toBe(false);
    expect(requiresPrivilegedMfa('external_collaborator')).toBe(false);
  });

  it('challenges only when an enrolled second factor can raise AAL1 to AAL2', () => {
    expect(shouldChallengeMfa({ currentLevel: 'aal1', nextLevel: 'aal2' })).toBe(true);
    expect(shouldChallengeMfa({ currentLevel: 'aal2', nextLevel: 'aal2' })).toBe(false);
    expect(shouldChallengeMfa({ currentLevel: 'aal1', nextLevel: 'aal1' })).toBe(false);
    expect(shouldChallengeMfa(null)).toBe(false);
  });

  it('allows only local dashboard return paths', () => {
    expect(sanitizeOfficeDestination('/dashboard')).toBe('/dashboard');
    expect(sanitizeOfficeDestination('/dashboard/matters/123')).toBe('/dashboard/matters/123');
    expect(sanitizeOfficeDestination('https://attacker.example')).toBe('/dashboard');
    expect(sanitizeOfficeDestination('//attacker.example/dashboard')).toBe('/dashboard');
    expect(sanitizeOfficeDestination('/portal')).toBe('/dashboard');
    expect(sanitizeOfficeDestination('/dashboard\\attacker.example')).toBe('/dashboard');
    expect(sanitizeOfficeDestination(null)).toBe('/dashboard');
  });

  it('requires a strong individual replacement password', () => {
    expect(validateRotatedPassword('Short1!')).toBe('Use at least 14 characters.');
    expect(validateRotatedPassword('ALLUPPERCASE123!')).toBe('Add at least one lowercase letter.');
    expect(validateRotatedPassword('alllowercase123!')).toBe('Add at least one uppercase letter.');
    expect(validateRotatedPassword('NoNumbersAllowed!')).toBe('Add at least one number.');
    expect(validateRotatedPassword('NoSymbolsAllowed123')).toBe('Add at least one symbol.');
    expect(validateRotatedPassword('IndividualLaw9!')).toBeNull();
  });
});
