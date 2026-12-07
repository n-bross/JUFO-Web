import { contactFieldLimits, findContactLengthError } from '../src/lib/contact-policy.js';
import { getPool } from './_lib/db.js';
import { ServiceUnavailableError, consumeRateLimit, describeError, getClientIp, readPositiveIntEnv } from './_lib/http.js';
import type { ApiRequest, ApiResponse } from './_lib/http.js';

// Schema: db/migrations/002_contact_requests.sql + 005_rate_limits.sql (apply before serving traffic).

type ContactPayload = { name: string; email: string; subject: string; message: string };

const RATE_LIMIT_MAX = readPositiveIntEnv('CONTACT_RATE_LIMIT_MAX', 5);
const RATE_LIMIT_WINDOW_MS = readPositiveIntEnv('CONTACT_RATE_LIMIT_WINDOW_MS', 10 * 60 * 1000);
const NOTIFICATION_TIMEOUT_MS = 5000;

function isValidEmail(email: string): boolean {
  return email.length <= contactFieldLimits.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Validates the raw JSON body; returns trimmed fields or null when the shape is wrong. */
function parseBody(body: unknown): (ContactPayload & { honeypot: string }) | null {
  if (typeof body !== 'object' || body === null) return null;
  const record = body as Record<string, unknown>;
  const fields = ['name', 'email', 'subject', 'message', 'honeypot'] as const;
  const values: Record<string, string> = {};
  for (const field of fields) {
    const value = record[field];
    if (value === undefined || value === null) {
      values[field] = '';
    } else if (typeof value === 'string') {
      values[field] = value.trim();
    } else {
      return null;
    }
  }
  return values as ContactPayload & { honeypot: string };
}

/**
 * Best-effort team notification. Failures are logged (without payload or credentials) and never
 * turn an already-stored request into an error response; the request stays in `contact_requests`.
 */
async function sendNotificationEmail(payload: ContactPayload): Promise<void> {
  const resendApiKey = process.env.RESEND_API_KEY;
  const teamEmail = process.env.CONTACT_TEAM_EMAIL;
  const fromEmail = process.env.CONTACT_FROM_EMAIL;

  if (!resendApiKey || !teamEmail) return;
  if (!fromEmail) {
    console.warn('contact notification skipped: CONTACT_FROM_EMAIL (verifizierter Absender) ist nicht gesetzt.');
    return;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [teamEmail],
        subject: `[Kontaktformular] ${payload.subject}`,
        text: `Neue Kontaktanfrage\n\nName: ${payload.name}\nE-Mail: ${payload.email}\nBetreff: ${payload.subject}\n\nNachricht:\n${payload.message}`,
      }),
      signal: AbortSignal.timeout(NOTIFICATION_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error('contact notification failed', { status: response.status });
    }
  } catch (error) {
    console.error('contact notification failed', { reason: (error as Error | null)?.name ?? 'unknown' });
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Methode nicht erlaubt.' });
    return;
  }

  const body = parseBody(req.body);
  if (!body) {
    res.status(400).json({ error: 'Ungültige Anfrage.' });
    return;
  }

  const { name, email, subject, message, honeypot } = body;

  if (honeypot.length > 0) {
    res.status(200).json({ ok: true });
    return;
  }

  if (!name || !email || !subject || !message) {
    res.status(400).json({ error: 'Bitte fülle alle Pflichtfelder aus.' });
    return;
  }

  const lengthError = findContactLengthError({ name, email, subject, message });
  if (lengthError) {
    res.status(400).json({ error: lengthError });
    return;
  }

  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Bitte gib eine gültige E-Mail-Adresse ein.' });
    return;
  }

  // PostgreSQL TEXT cannot store NUL characters.
  if ([name, email, subject, message].some((value) => value.includes('\u0000'))) {
    res.status(400).json({ error: 'Eingaben enthalten ungültige Zeichen.' });
    return;
  }

  try {
    if (!(await consumeRateLimit('contact', getClientIp(req), RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS))) {
      res.status(429).json({ error: 'Zu viele Anfragen. Bitte versuche es später erneut.' });
      return;
    }

    await getPool().query(
      'INSERT INTO contact_requests (name, email, subject, message) VALUES ($1, $2, $3, $4)',
      [name, email, subject, message],
    );
  } catch (error) {
    console.error('contact api error', describeError(error));
    if (error instanceof ServiceUnavailableError) {
      res.setHeader('Retry-After', '600');
      res.status(503).json({ error: 'Das Kontaktformular ist gerade nicht verfügbar. Bitte versuche es später erneut.' });
      return;
    }
    res.status(500).json({ error: 'Interner Fehler beim Speichern der Anfrage.' });
    return;
  }

  await sendNotificationEmail({ name, email, subject, message });
  res.status(201).json({ ok: true, message: 'Nachricht erfolgreich gesendet.' });
}
