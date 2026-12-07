import { getPool } from './_lib/db.js';
import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { describeError } from './_lib/http.js';
import type { EventAvailability } from '../src/data/events.js';

// Schema: db/migrations/000_events.sql + 001_event_registrations.sql.

const NAME_MAX = 120;
const EMAIL_MAX = 254;
const MESSAGE_MAX = 1000;

type EventRow = {
  id: string;
  capacity: number | null;
  registration_open: boolean;
  registration_closes_at: string;
  confirmed: number;
};

function isValidEmail(email: string) {
  return email.length <= EMAIL_MAX && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function toAvailability(row: EventRow, now: Date): EventAvailability {
  const spotsLeft = row.capacity === null ? null : Math.max(row.capacity - row.confirmed, 0);
  return {
    capacity: row.capacity,
    confirmed: row.confirmed,
    spotsLeft,
    registrationOpen:
      row.registration_open && new Date(row.registration_closes_at) > now && (spotsLeft === null || spotsLeft > 0),
  };
}

const EVENT_SELECT = `
  SELECT e.id, e.capacity, e.registration_open,
         COALESCE(e.registration_deadline, e.starts_at) AS registration_closes_at,
         (SELECT COUNT(*)::int FROM event_registrations r
           WHERE r.event_id = e.id AND r.status = 'confirmed') AS confirmed
    FROM events e`;

type ParsedRegistration = { eventId: string; name: string; email: string; message: string | null };

function parseRegistration(body: unknown): ParsedRegistration | string {
  if (typeof body !== 'object' || body === null) return 'Ungültige Anfrage.';
  const { eventId, name, email, message } = body as Record<string, unknown>;

  if (typeof eventId !== 'string' || typeof name !== 'string' || typeof email !== 'string') {
    return 'Bitte eventId, Name und E-Mail angeben.';
  }
  if (message !== undefined && message !== null && typeof message !== 'string') {
    return 'Ungültige Anmerkung.';
  }

  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedMessage = typeof message === 'string' ? message.trim() : '';

  if (!eventId.trim() || !trimmedName) return 'Bitte eventId, Name und E-Mail angeben.';
  if (trimmedName.length > NAME_MAX) return `Der Name darf höchstens ${NAME_MAX} Zeichen lang sein.`;
  if (!isValidEmail(normalizedEmail)) return 'Bitte gib eine gültige E-Mail-Adresse ein.';
  if (trimmedMessage.length > MESSAGE_MAX) return `Die Anmerkung darf höchstens ${MESSAGE_MAX} Zeichen lang sein.`;
  if ([eventId, trimmedName, normalizedEmail, trimmedMessage].some((value) => value.includes('\u0000'))) {
    return 'Eingaben enthalten ungültige Zeichen.';
  }

  return { eventId, name: trimmedName, email: normalizedEmail, message: trimmedMessage || null };
}

async function handleGet(res: ApiResponse) {
  const now = new Date();
  const result = await getPool().query<EventRow>(EVENT_SELECT);
  const availability = Object.fromEntries(result.rows.map((row) => [row.id, toAvailability(row, now)]));
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ availability });
}

async function handlePost(req: ApiRequest, res: ApiResponse) {
  const parsed = parseRegistration(req.body);
  if (typeof parsed === 'string') {
    return res.status(400).json({ message: parsed });
  }

  const client = await getPool().connect();
  try {
    await client.query('BEGIN');

    // Lock the event row so concurrent requests cannot both take the last place.
    const locked = await client.query('SELECT id FROM events WHERE id = $1 FOR UPDATE', [parsed.eventId]);
    if (locked.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Das angegebene Event wurde nicht gefunden.' });
    }

    const eventResult = await client.query<EventRow>(`${EVENT_SELECT} WHERE e.id = $1`, [parsed.eventId]);
    const availability = toAvailability(eventResult.rows[0], new Date());
    if (!availability.registrationOpen) {
      await client.query('ROLLBACK');
      const full = availability.spotsLeft === 0;
      return res.status(409).json({
        message: full ? 'Dieses Event ist leider ausgebucht.' : 'Die Anmeldung für dieses Event ist geschlossen.',
        availability,
      });
    }

    // status uses the schema default ('confirmed').
    const insert = await client.query<{ id: string }>(
      `INSERT INTO event_registrations (event_id, name, email, message)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [parsed.eventId, parsed.name, parsed.email, parsed.message],
    );
    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Anmeldung erfolgreich gespeichert.',
      registrationId: insert.rows[0].id,
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    if (req.method === 'GET') return await handleGet(res);
    if (req.method === 'POST') return await handlePost(req, res);
  } catch (error) {
    const code = (error as { code?: string } | null)?.code;
    if (code === '23505') {
      return res.status(409).json({ message: 'Du bist für dieses Event mit dieser E-Mail bereits angemeldet.' });
    }
    console.error('event-registrations api error', { method: req.method, ...describeError(error) });
    return res.status(500).json({ message: 'Interner Serverfehler bei der Anmeldung.' });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ message: 'Methode nicht erlaubt.' });
}
