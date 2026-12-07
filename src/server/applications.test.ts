import { describe, expect, it } from 'vitest';
import { validateApplicationPayload } from './applications.js';

const valid = {
  vorname: 'Max',
  nachname: 'Mustermann',
  email: 'max@example.de',
  alter: '18',
  wohnort: 'Grafing',
  motivation: 'Ich möchte Grafing für Jugendliche besser machen.',
  consent: true,
};

describe('validateApplicationPayload', () => {
  it('accepts a valid application and normalises it', () => {
    const result = validateApplicationPayload({ ...valid, vorname: '  Max  ' });
    expect(result).toEqual({ success: true, data: { ...valid, vorname: 'Max', parentalConsent: false } });
  });

  it('requires parental consent under 16', () => {
    expect(validateApplicationPayload({ ...valid, alter: '15' }).success).toBe(false);
    const result = validateApplicationPayload({ ...valid, alter: '15', parentalConsent: true });
    expect(result).toEqual({ success: true, data: { ...valid, alter: '15', parentalConsent: true } });
  });

  it('ignores parental consent from 16 on', () => {
    const result = validateApplicationPayload({ ...valid, alter: '16', parentalConsent: true });
    expect(result).toEqual({ success: true, data: { ...valid, alter: '16', parentalConsent: false } });
  });

  it.each(['18years', '18.5', '', ' ', '1e1'])('rejects non-integer age %j', (alter) => {
    const result = validateApplicationPayload({ ...valid, alter });
    expect(result.success).toBe(false);
  });

  it.each(['12', '26'])('rejects age %s outside the membership range', (alter) => {
    expect(validateApplicationPayload({ ...valid, alter }).success).toBe(false);
  });

  it('names both bounds when the motivation is too long', () => {
    const result = validateApplicationPayload({ ...valid, motivation: 'x'.repeat(4001) });
    expect(result).toEqual({ success: false, errors: ['Motivation muss zwischen 20 und 4000 Zeichen lang sein.'] });
  });

  it('rejects an over-long email before running the regex', () => {
    const email = `${'a'.repeat(250)}@${'b.'.repeat(5000)}de`;
    expect(validateApplicationPayload({ ...valid, email }).success).toBe(false);
  });

  it('rejects NUL characters that PostgreSQL cannot store', () => {
    expect(validateApplicationPayload({ ...valid, wohnort: 'Graf\u0000ing' }).success).toBe(false);
  });

  it('requires explicit consent', () => {
    expect(validateApplicationPayload({ ...valid, consent: 'true' }).success).toBe(false);
  });
});
