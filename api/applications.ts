import { randomUUID, timingSafeEqual } from 'node:crypto';
import { applicationStatuses, isApplicationStatus } from '../src/types/application.js';
import type { ApplicationInput, ApplicationStatus } from '../src/types/application.js';
import { validateApplicationPayload } from '../src/server/applications.js';
import { getPool } from './_lib/db.js';
import {
  ServiceUnavailableError,
  consumeRateLimit,
  describeError,
  getClientIp,
  hashClientIdentifier,
  readPositiveIntEnv,
} from './_lib/http.js';
import type { ApiRequest, ApiResponse } from './_lib/http.js';

// Schema: db/migrations/003_applications.sql + 004 + 005 + 006 (apply before serving traffic).
// Die Spalten aus 006 (parental_consent_timestamp, status_changed_at) werden zusätzlich einmal pro
// Instanz idempotent nachgezogen; fehlen sie trotzdem, werden Bewerbungen mit Elterneinverständnis mit 503 abgelehnt.

const RATE_LIMIT_MAX = readPositiveIntEnv('APPLICATION_RATE_LIMIT_MAX', 5);
const RATE_LIMIT_WINDOW_MS = readPositiveIntEnv('APPLICATION_RATE_LIMIT_WINDOW_MS', 60 * 60 * 1000);
const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 200;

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

/** Fehlende Spalte (Postgres SQLSTATE 42703), z. B. wenn Migration 006 noch nicht gelaufen ist. */
const isUndefinedColumn = (error: unknown) => (error as { code?: unknown } | null)?.code === '42703';

let retentionColumnsTried = false;

/** Schemaanpassungen aus 004/006 idempotent nachziehen (einmal pro Instanz, Fehler werden nur geloggt). */
const ensureRetentionColumns = async () => {
  if (retentionColumnsTried) return;
  retentionColumnsTried = true;
  try {
    await getPool().query(`
      ALTER TABLE applications
        ADD COLUMN IF NOT EXISTS parental_consent_timestamp TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMPTZ
    `);
  } catch (error) {
    console.warn('applications: migration 006 columns not applied', { code: (error as { code?: string })?.code });
  }
  try {
    // Aus 004_applications_consent_ip.sql: ohne IP_HASH_SECRET wird ip_hash = NULL gespeichert.
    await getPool().query('ALTER TABLE applications ALTER COLUMN ip_hash DROP NOT NULL');
  } catch (error) {
    console.warn('applications: ip_hash NOT NULL not dropped', { code: (error as { code?: string })?.code });
  }
};

const createApplication = async (input: ApplicationInput, clientIp: string) => {
  await ensureRetentionColumns();

  const id = randomUUID();
  const nowIso = new Date().toISOString();
  const baseValues = [
    id,
    nowIso,
    nowIso,
    hashClientIdentifier(clientIp),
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
       VALUES ($1, $2, $3, $4, 'new', $5, $6, $7, $8, $9, $10, $11, $12)`,
      [...baseValues, input.parentalConsent ? nowIso : null],
    );
  } catch (error) {
    if (!isUndefinedColumn(error)) throw error;
    // Spalte fehlt noch: Elterneinverständnis muss nachweisbar gespeichert werden, sonst nicht annehmen.
    if (input.parentalConsent) {
      throw new ServiceUnavailableError('parental_consent_timestamp missing; apply db/migrations/006_retention.sql');
    }
    await getPool().query(
      `INSERT INTO applications (
         id, created_at, consent_timestamp, ip_hash, status,
         vorname, nachname, email, alter, wohnort, motivation, consent
       )
       VALUES ($1, $2, $3, $4, 'new', $5, $6, $7, $8, $9, $10, $11)`,
      baseValues,
    );
  }

  return { id };
};

const listApplications = async (status: ApplicationStatus | undefined, limit: number, offset: number) => {
  await ensureRetentionColumns();

  const query = (extraColumns: string) =>
    getPool().query(
      `SELECT id, created_at, consent_timestamp, status,
              vorname, nachname, email, alter, wohnort, motivation, consent${extraColumns}
         FROM applications
        WHERE ($1::text IS NULL OR status = $1)
        ORDER BY created_at DESC, id DESC
        LIMIT $2 OFFSET $3`,
      [status ?? null, limit, offset],
    );

  try {
    return (await query(', parental_consent_timestamp, status_changed_at')).rows;
  } catch (error) {
    if (!isUndefinedColumn(error)) throw error;
    return (await query('')).rows;
  }
};

/** Parses an optional non-negative integer query parameter; returns null when invalid. */
const parseIntParam = (raw: string | string[] | undefined, fallback: number, max: number): number | null => {
  if (raw === undefined) return fallback;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return value <= max ? value : null;
};

async function handlePost(req: ApiRequest, res: ApiResponse) {
  // Erst validieren (ohne DB-Zugriff), dann zählen: ungültige Eingaben bekommen immer eine 400.
  const validation = validateApplicationPayload(req.body);
  if (!validation.success) {
    return res.status(400).json({ message: 'Validierung fehlgeschlagen.', errors: validation.errors });
  }

  const clientIp = getClientIp(req);
  if (!(await consumeRateLimit('applications', clientIp, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS))) {
    return res.status(429).json({ message: 'Zu viele Bewerbungen. Bitte versuche es später erneut.' });
  }

  const created = await createApplication(validation.data, clientIp);
  return res.status(201).json({ message: 'Bewerbung erfolgreich gespeichert.', id: created.id });
}

async function handleGet(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (!verifyAdminToken(req)) {
    res.setHeader('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ message: 'Nicht autorisiert. Gültiges Admin-Bearer-Token erforderlich.' });
  }

  const statusRaw = req.query?.status;
  if (statusRaw !== undefined && !isApplicationStatus(statusRaw)) {
    return res.status(400).json({ message: 'Ungültiger Status-Filter.', allowed: applicationStatuses });
  }
  const status: ApplicationStatus | undefined = statusRaw;

  const limit = parseIntParam(req.query?.limit, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  const offset = parseIntParam(req.query?.offset, 0, Number.MAX_SAFE_INTEGER);
  if (limit === null || limit === 0 || offset === null) {
    return res.status(400).json({ message: `limit (1–${MAX_PAGE_SIZE}) und offset müssen ganze Zahlen sein.` });
  }

  const applications = await listApplications(status, limit, offset);
  return res.status(200).json({
    applications,
    count: applications.length,
    limit,
    offset,
    filter: { status: status ?? null },
  });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    if (req.method === 'POST') return await handlePost(req, res);
    if (req.method === 'GET') return await handleGet(req, res);
  } catch (error) {
    // Log only technical details, never applicant data or credentials.
    console.error('applications api error', { method: req.method, ...describeError(error) });
    if (error instanceof ServiceUnavailableError) {
      res.setHeader('Retry-After', '600');
      return res.status(503).json({ message: 'Bewerbungen sind gerade nicht möglich. Bitte versuche es später erneut.' });
    }
    return res.status(500).json({ message: 'Interner Serverfehler. Bitte versuche es später erneut.' });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ message: 'Methode nicht erlaubt.' });
}
