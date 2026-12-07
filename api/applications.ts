import { applicationStatuses, isApplicationStatus } from '../src/types/application';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { getPool } from './db.js';
import { validateApplicationPayload } from '../src/server/applications';
import type { ApplicationInput, ApplicationStatus } from '../src/types/application';

type ApiRequest = {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
};

type ApiResponse = {
  status: (statusCode: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
};

const getIpAddress = (req: ApiRequest) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (Array.isArray(forwarded)) return forwarded[0];
  if (typeof forwarded === 'string') return forwarded.split(',')[0]?.trim() ?? '';
  return req.socket?.remoteAddress ?? '';
};

const verifyAdminToken = (req: ApiRequest): boolean => {
  const configuredToken = process.env.ADMIN_API_TOKEN?.trim() ?? '';
  if (!configuredToken) return false;

  const authHeader = req.headers['authorization'];
  const rawAuth = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (typeof rawAuth !== 'string' || !rawAuth.startsWith('Bearer ')) {
    return false;
  }

  const providedToken = rawAuth.slice('Bearer '.length).trim();
  const a = Buffer.from(providedToken, 'utf8');
  const b = Buffer.from(configuredToken, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
};

/** Fehlende Spalte (Postgres SQLSTATE 42703), z. B. wenn Migration 004 noch nicht gelaufen ist. */
const isUndefinedColumn = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: unknown }).code === '42703';

let schemaReady: Promise<void> | null = null;

const ensureApplicationsTable = () => {
  schemaReady ??= (async () => {
    await getPool().query(`
      CREATE TABLE IF NOT EXISTS applications (
        id UUID PRIMARY KEY,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        consent_timestamp TIMESTAMPTZ NOT NULL,
        ip_hash TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'new',
        vorname TEXT NOT NULL,
        nachname TEXT NOT NULL,
        email TEXT NOT NULL,
        alter TEXT NOT NULL,
        wohnort TEXT NOT NULL,
        motivation TEXT NOT NULL,
        consent BOOLEAN NOT NULL DEFAULT TRUE
      )
    `);
    // Abwärtskompatibel: bestehende Tabellen bekommen die Spalten nachträglich (siehe db/migrations/004).
    // Schlägt das fehl (z. B. fehlende ALTER-Rechte), laufen Bewerbungen trotzdem weiter – siehe Fallbacks unten.
    try {
      await getPool().query(`
        ALTER TABLE applications
          ADD COLUMN IF NOT EXISTS parental_consent_timestamp TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMPTZ
      `);
    } catch (error) {
      console.warn('[applications] Migration 004 (Spalten) nicht anwendbar:', error);
    }
  })().catch((error) => {
    schemaReady = null; // beim nächsten Request erneut versuchen
    throw error;
  });
  return schemaReady;
};

const createApplication = async (input: ApplicationInput, ipAddress: string, status: ApplicationStatus = 'new') => {
  await ensureApplicationsTable();

  const id = randomUUID();
  const nowIso = new Date().toISOString();
  const ipHash = createHash('sha256').update(ipAddress || 'unknown').digest('hex');

  const baseValues = [
    id,
    nowIso,
    nowIso,
    ipHash,
    status,
    input.vorname,
    input.nachname,
    input.email,
    input.alter,
    input.wohnort,
    input.motivation,
    input.consent,
  ];

  try {
    await getPool().query(
      `INSERT INTO applications (
         id, created_at, consent_timestamp, ip_hash, status,
         vorname, nachname, email, alter, wohnort, motivation, consent,
         parental_consent_timestamp
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [...baseValues, input.parentalConsent ? nowIso : null],
    );
  } catch (error) {
    if (!isUndefinedColumn(error)) throw error;
    // Spalte fehlt noch: Bewerbung ohne Zeitstempel des Elterneinverständnisses speichern.
    console.warn('[applications] parental_consent_timestamp fehlt, speichere ohne.');
    await getPool().query(
      `INSERT INTO applications (
         id, created_at, consent_timestamp, ip_hash, status,
         vorname, nachname, email, alter, wohnort, motivation, consent
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      baseValues,
    );
  }

  return { id };
};

const listApplications = async (status?: ApplicationStatus) => {
  await ensureApplicationsTable();

  const query = (extraColumns: string) =>
    getPool().query(
      `SELECT id, created_at, consent_timestamp, ip_hash, status,
              vorname, nachname, email, alter, wohnort, motivation, consent${extraColumns}
         FROM applications
        WHERE ($1::text IS NULL OR status = $1)
        ORDER BY created_at DESC`,
      [status ?? null],
    );

  try {
    return (await query(', parental_consent_timestamp, status_changed_at')).rows;
  } catch (error) {
    if (!isUndefinedColumn(error)) throw error;
    return (await query('')).rows;
  }
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    return await handle(req, res);
  } catch (error) {
    console.error('[applications] Fehler', error);
    return res.status(500).json({ message: 'Interner Fehler. Bitte später erneut versuchen.' });
  }
}

async function handle(req: ApiRequest, res: ApiResponse) {
  if (req.method === 'POST') {
    const validation = validateApplicationPayload(req.body);

    if (!validation.success) {
      return res.status(400).json({ message: 'Validierung fehlgeschlagen.', errors: validation.errors });
    }

    const created = await createApplication(validation.data, getIpAddress(req));
    return res.status(201).json({ message: 'Bewerbung erfolgreich gespeichert.', id: created.id });
  }

  if (req.method === 'GET') {
    if (!verifyAdminToken(req)) {
      res.setHeader('WWW-Authenticate', 'Bearer');
      return res.status(401).json({ message: 'Nicht autorisiert. Gültiges Admin-Bearer-Token erforderlich.' });
    }

    const statusRaw = req.query?.status;
    const statusValue = typeof statusRaw === 'string' && statusRaw !== '' ? statusRaw : undefined;

    if (statusValue !== undefined && !isApplicationStatus(statusValue)) {
      return res.status(400).json({
        message: 'Ungültiger Status-Filter.',
        allowed: applicationStatuses,
      });
    }
    const statusParam: ApplicationStatus | undefined = statusValue;

    const applications = await listApplications(statusParam);
    return res.status(200).json({ applications, count: applications.length, filter: { status: statusParam ?? null } });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ message: 'Methode nicht erlaubt.' });
}
