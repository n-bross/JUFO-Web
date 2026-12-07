export const applicationStatuses = ['new', 'in_review', 'accepted', 'rejected'] as const;

export type ApplicationStatus = (typeof applicationStatuses)[number];

export type ApplicationInput = {
  vorname: string;
  nachname: string;
  email: string;
  alter: string;
  wohnort: string;
  motivation: string;
  consent: boolean;
  /** Pflicht bei Alter unter 16 (Art. 8 DSGVO): Eltern bzw. Erziehungsberechtigte sind einverstanden. */
  parentalConsent: boolean;
};

/** Ab diesem Alter ist keine Einverständniserklärung der Eltern nötig (Art. 8 DSGVO). */
export const PARENTAL_CONSENT_AGE = 16;

export type ApplicationRecord = ApplicationInput & {
  id: string;
  created_at: string;
  consent_timestamp: string;
  ip_hash: string | null;
  status: ApplicationStatus;
};

export const isApplicationStatus = (value: unknown): value is ApplicationStatus =>
  typeof value === 'string' && applicationStatuses.includes(value as ApplicationStatus);
