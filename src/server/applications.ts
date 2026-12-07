import { membership } from '../data/organization.js';
import { PARENTAL_CONSENT_AGE } from '../types/application.js';
import type { ApplicationInput } from '../types/application.js';

/** Shared validation for membership applications (used by `api/applications.ts`). */

export const applicationLimits = {
  name: { min: 2, max: 80 },
  email: { max: 255 },
  wohnort: { min: 2, max: 120 },
  motivation: { min: 20, max: 4000 },
} as const;

type ValidationResult =
  | { success: true; data: ApplicationInput }
  | { success: false; errors: string[] };

const isStringInRange = (value: unknown, min: number, max: number): value is string =>
  typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateApplicationPayload = (payload: unknown): ValidationResult => {
  const errors: string[] = [];

  if (typeof payload !== 'object' || payload === null) {
    return { success: false, errors: ['Ungültiger Request-Body.'] };
  }

  const data = payload as Record<string, unknown>;
  // PostgreSQL TEXT cannot store NUL characters.
  if (Object.values(data).some((value) => typeof value === 'string' && value.includes('\u0000'))) {
    return { success: false, errors: ['Eingaben enthalten ungültige Zeichen.'] };
  }
  const { name, wohnort, motivation } = applicationLimits;

  if (!isStringInRange(data.vorname, name.min, name.max)) errors.push(`Vorname muss zwischen ${name.min} und ${name.max} Zeichen lang sein.`);
  if (!isStringInRange(data.nachname, name.min, name.max)) errors.push(`Nachname muss zwischen ${name.min} und ${name.max} Zeichen lang sein.`);

  // Length first: keeps the regex away from oversized input.
  const email = typeof data.email === 'string' ? data.email.trim() : '';
  if (email.length > applicationLimits.email.max || !EMAIL_PATTERN.test(email)) {
    errors.push('E-Mail-Adresse ist ungültig.');
  }

  // Whole-string integer only: "18years" or "18.5" are rejected instead of truncated.
  const alterRaw = typeof data.alter === 'string' ? data.alter.trim() : '';
  const alter = /^\d{1,3}$/.test(alterRaw) ? Number(alterRaw) : Number.NaN;
  if (Number.isNaN(alter) || alter < membership.minAge || alter > membership.maxAge) {
    errors.push(`Alter muss zwischen ${membership.minAge} und ${membership.maxAge} liegen.`);
  }

  if (!isStringInRange(data.wohnort, wohnort.min, wohnort.max)) errors.push(`Wohnort muss zwischen ${wohnort.min} und ${wohnort.max} Zeichen lang sein.`);
  if (!isStringInRange(data.motivation, motivation.min, motivation.max)) {
    errors.push(`Motivation muss zwischen ${motivation.min} und ${motivation.max} Zeichen lang sein.`);
  }
  if (data.consent !== true) errors.push('Datenschutzeinwilligung ist erforderlich.');

  const needsParentalConsent = !Number.isNaN(alter) && alter < PARENTAL_CONSENT_AGE;
  if (needsParentalConsent && data.parentalConsent !== true) {
    errors.push('Unter 16 Jahren ist das Einverständnis deiner Eltern bzw. Erziehungsberechtigten erforderlich.');
  }

  if (errors.length > 0) return { success: false, errors };

  return {
    success: true,
    data: {
      vorname: (data.vorname as string).trim(),
      nachname: (data.nachname as string).trim(),
      email,
      alter: String(alter),
      wohnort: (data.wohnort as string).trim(),
      motivation: (data.motivation as string).trim(),
      consent: true,
      parentalConsent: needsParentalConsent,
    },
  };
};
