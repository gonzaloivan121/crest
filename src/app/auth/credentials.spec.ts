import {
  createCredential,
  formatCode,
  matchesCredential,
  normalizeCode,
  sha256Hex,
  validateNewPassword,
} from './credentials';

describe('credentials', () => {
  it('hashes with SHA-256', () => {
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256Hex('a'.repeat(100))).toBe('2816597888e4a0d3a36b82b83316ab32680eb8f00f8cd3b904d681246d285a0e');
  });

  it('verifies salted credentials', () => {
    const credential = createCredential('CorrectHorse42', 'salt');
    expect(matchesCredential('CorrectHorse42', credential)).toBe(true);
    expect(matchesCredential('correcthorse42', credential)).toBe(false);
    expect(createCredential('CorrectHorse42', 'other').hash).not.toBe(credential.hash);
  });

  it('validates new passwords', () => {
    expect(validateNewPassword('short1', 'short1')).toContain('at least 12');
    expect(validateNewPassword('onlyletterslong', 'onlyletterslong')).toContain('letter and one number');
    expect(validateNewPassword('ValidPassword12', 'ValidPassword13')).toBe('Passwords do not match.');
    expect(validateNewPassword('ValidPassword12', 'ValidPassword12')).toBeNull();
  });

  it('formats and normalizes codes', () => {
    expect(formatCode([0, 1, 2, 3, 4, 5, 6, 7])).toBe('ABCD-EFGH');
    expect(normalizeCode(' abcd-efgh ')).toBe('ABCDEFGH');
  });
});
