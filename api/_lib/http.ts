import { createHmac } from 'node:crypto';
import { getPool } from './db.js';

export type ApiRequest = {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
};

export type ApiResponse = {
  status: (statusCode: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
};

const firstHeader = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

/**
 * Client IP as verified by the platform. On Vercel `x-real-ip` / `x-vercel-forwarded-for`
 * are set by the edge and cannot be chosen by the caller, unlike a raw X-Forwarded-For chain.
 * X-Forwarded-For is only honoured when TRUST_PROXY_FORWARDED_FOR=true (self-hosted behind a
 * proxy that overwrites the header).
 */
export function getClientIp(req: ApiRequest): string {
  const platformIp = firstHeader(req.headers['x-vercel-forwarded-for']) ?? firstHeader(req.headers['x-real-ip']);
  if (platformIp) return platformIp.split(',')[0].trim();

  if (process.env.TRUST_PROXY_FORWARDED_FOR === 'true') {
    const forwarded = firstHeader(req.headers['x-forwarded-for']);
    if (forwarded) return forwarded.split(',')[0].trim();
  }

  return req.socket?.remoteAddress ?? '';
}

/**
 * Keyed hash of a client identifier (HMAC-SHA256). Returns null when no secret is configured,
 * so we never store an unkeyed hash that could be reversed by brute-forcing the IPv4 space.
 */
export function hashClientIdentifier(value: string): string | null {
  const secret = process.env.IP_HASH_SECRET?.trim();
  if (!secret || !value) return null;
  return createHmac('sha256', secret).update(value).digest('hex');
}

/** Schema/Konfiguration fehlt: Anfrage mit 503 ablehnen (später erneut versuchbar). */
export class ServiceUnavailableError extends Error {
  readonly code = 'SERVICE_UNAVAILABLE';
  constructor(message: string) {
    super(message);
    this.name = 'ServiceUnavailableError';
  }
}

/**
 * Fixed-window rate limit backed by Postgres, so the quota is shared across serverless
 * instances and survives cold starts. Expired rows are pruned opportunistically.
 */
export async function consumeRateLimit(scope: string, clientIp: string, max: number, windowMs: number): Promise<boolean> {
  const key = `${scope}:${hashClientIdentifier(clientIp) ?? (clientIp || 'unknown')}`;
  const pool = getPool();

  let result;
  try {
    result = await pool.query<{ count: number }>(
      `INSERT INTO rate_limits (key, count, reset_at)
       VALUES ($1, 1, NOW() + ($2::bigint * INTERVAL '1 millisecond'))
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= NOW() THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= NOW() THEN EXCLUDED.reset_at ELSE rate_limits.reset_at END
       RETURNING count`,
      [key, windowMs],
    );
  } catch (error) {
    // Tabelle aus 005_rate_limits.sql fehlt (SQLSTATE 42P01): fail closed statt ungedrosselt annehmen.
    if ((error as { code?: unknown } | null)?.code === '42P01') {
      throw new ServiceUnavailableError('rate_limits table missing; apply db/migrations/005_rate_limits.sql');
    }
    throw error;
  }

  if (Math.random() < 0.02) {
    pool.query('DELETE FROM rate_limits WHERE reset_at < NOW()').catch(() => undefined);
  }

  return (result.rows[0]?.count ?? 0) <= max;
}

/** Reads a positive integer setting; invalid values fall back to the documented default. */
export function readPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    console.warn(`${name} ist ungültig (${JSON.stringify(raw)}); verwende Standardwert ${fallback}.`);
    return fallback;
  }
  return value;
}

/**
 * Technische Fehlerangaben fürs Log: nur Code (SQLSTATE, Node-Fehlercode oder eigener Code wie
 * DATABASE_URL_MISSING) und Fehlertyp. Bewusst keine Meldung: Postgres-/Verbindungsfehler können
 * Formularwerte oder Konfiguration enthalten.
 */
export function describeError(error: unknown): { code?: string; name?: string } {
  const e = error as { code?: unknown; name?: unknown } | null;
  return {
    code: typeof e?.code === 'string' ? e.code : undefined,
    name: typeof e?.name === 'string' ? e.name : undefined,
  };
}
