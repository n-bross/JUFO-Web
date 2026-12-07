/** Endpoints of the serverless API (see /api). */
export const API_ENDPOINTS = {
  eventRegistrations: '/api/event-registrations',
  contact: '/api/contact',
  applications: '/api/applications',
} as const;

export const NETWORK_ERROR_MESSAGE = 'Netzwerkfehler. Bitte prüfe deine Verbindung und versuche es erneut.';

export type ApiResult = {
  ok: boolean;
  status: number;
  /** Parsed JSON object, or null for empty, non-JSON or non-object bodies. */
  data: Record<string, unknown> | null;
};

async function readJsonObject(response: Response): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = JSON.parse(await response.text());
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Fetch that never throws on unexpected bodies; network failures still reject. */
export async function requestJson(url: string, init?: RequestInit): Promise<ApiResult> {
  const response = await fetch(url, init);
  return { ok: response.ok, status: response.status, data: await readJsonObject(response) };
}

export function postJson(url: string, body: unknown): Promise<ApiResult> {
  return requestJson(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/**
 * Picks a user-facing error from a server response: `errors` (string array), then
 * `message` / `error` strings, else the given German fallback.
 */
export function getErrorMessage(data: Record<string, unknown> | null, fallback: string): string {
  const errors = data?.errors;
  if (Array.isArray(errors) && errors.length > 0 && errors.every((e) => typeof e === 'string')) {
    return errors.join(' ');
  }
  if (typeof data?.message === 'string' && data.message) return data.message;
  if (typeof data?.error === 'string' && data.error) return data.error;
  return fallback;
}
