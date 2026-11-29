/** Shared organisation facts. Safe to import from client and server code. */
export const organization = {
  name: 'Jugendforum Grafing',
  foundingYear: 2018,
  activeMembersLabel: '50+',
  activitiesPerYear: 12,
  venue: {
    name: 'Jugendtreff Grafing',
    street: 'Bahnhofstr. 5',
    city: '85567 Grafing b. München',
  },
  meetingCadence: 'Jeden Monat',
} as const;

export const contact = {
  email: 'info@jufo-grafing.de',
  instagramHandle: 'jufo.grafing',
  /** Set to a verified wa.me link (with full phone number) to show WhatsApp contact options. */
  whatsappUrl: null as string | null,
} as const;

export const instagramUrl = `https://instagram.com/${contact.instagramHandle}`;
export const mailtoUrl = `mailto:${contact.email}`;

/** Membership eligibility, shared by public copy, the application form and server validation. */
export const membership = {
  minAge: 13,
  maxAge: 25,
} as const;

export const membershipAgeRangeLabel = `${membership.minAge}- bis ${membership.maxAge}-Jährigen`;
