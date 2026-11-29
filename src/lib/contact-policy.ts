/** Field limits for the contact form, shared by the client form and `api/contact.ts`. */
export const contactFieldLimits = {
  name: 120,
  email: 254,
  subject: 200,
  message: 5000,
} as const;

export type ContactField = keyof typeof contactFieldLimits;

export const contactFieldLabels: Record<ContactField, string> = {
  name: 'Name',
  email: 'E-Mail',
  subject: 'Betreff',
  message: 'Nachricht',
};

/** Returns a German error message for the first field that is too long, or null. */
export function findContactLengthError(values: Record<ContactField, string>): string | null {
  for (const field of Object.keys(contactFieldLimits) as ContactField[]) {
    if (values[field].length > contactFieldLimits[field]) {
      return `${contactFieldLabels[field]} darf höchstens ${contactFieldLimits[field]} Zeichen lang sein.`;
    }
  }
  return null;
}
