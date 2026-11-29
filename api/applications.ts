import { randomUUID, timingSafeEqual } from 'node:crypto';
import { applicationStatuses, isApplicationStatus } from '../src/types/application';
import type { ApplicationInput, ApplicationStatus } from '../src/types/application';
import { validateApplicationPayload } from '../src/server/applications';
import { getPool } from './_lib/db.js';
import { consumeRateLimit, getClientIp, hashClientIdentifier, readPositiveIntEnv } from './_lib/http';
import type { ApiRequest, ApiResponse } from './_lib/http';

// Schema: db/migrations/003_applications.sql + 004 + 005 (apply before serving traffic).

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

const createApplication = async (input: ApplicationInput, clientIp: string) => {
  const id = randomUUID();
  const nowIso = new Date().toISOString();

  await getPool().query(
    `INSERT INTO applications (
       id, created_at, consent_timestamp, ip_hash, status,
       vorname, nachname, email, alter, wohnort, motivation, consent
     )
     VALUES ($1, $2, $3, $4, 'new', $5, $6, $7, $8, $9, $10, $11)`,
    [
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
    ],
  );

  return { id };
};

const listApplications = async (status: ApplicationStatus | undefined, limit: number, offset: number) => {
  const result = await getPool().query(
    `SELECT id, created_at, consent_timestamp, status,
            vorname, nachname, email, alter, wohnort, motivation, consent
       FROM applications
      WHERE ($1::text IS NULL OR status = $1)
      ORDER BY created_at DESC, id DESC
      LIMIT $2 OFFSET $3`,
    [status ?? null, limit, offset],
  );

  return result.rows;
};

/** Parses an optional non-negative integer query parameter; returns null when invalid. */
const parseIntParam = (raw: string | string[] | undefined, fallback: number, max: number): number | null => {
  if (raw === undefined) return fallback;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return value <= max ? value : null;
};

async function handlePost(req: ApiRequest, res: ApiResponse) {
  const clientIp = getClientIp(req);
  if (!(await consumeRateLimit('applications', clientIp, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS))) {
    return res.status(429).json({ message: 'Zu viele Bewerbungen. Bitte versuche es später erneut.' });
  }

  const validation = validateApplicationPayload(req.body);
  if (!validation.success) {
    return res.status(400).json({ message: 'Validierung fehlgeschlagen.', errors: validation.errors });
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
    const code = (error as { code?: string } | null)?.code;
    console.error('applications api error', { method: req.method, code });
    return res.status(500).json({ message: 'Interner Serverfehler. Bitte versuche es später erneut.' });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ message: 'Methode nicht erlaubt.' });
}
