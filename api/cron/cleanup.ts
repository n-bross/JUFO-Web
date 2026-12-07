import { timingSafeEqual } from 'node:crypto';
import { getPool } from '../_lib/db.js';

/**
 * Automatische Löschung nach den Fristen der Datenschutzerklärung.
 * Wird täglich von Vercel Cron aufgerufen (vercel.json → crons). Vercel sendet dabei
 * `Authorization: Bearer $CRON_SECRET`. Ohne gesetztes CRON_SECRET lehnt der Endpunkt jeden Aufruf ab.
 *
 * - Rate-Limit-Zähler: nach Ablauf ihres Zählfensters
 * - Kontaktanfragen: 6 Monate nach Eingang
 * - Event-Anmeldungen: 3 Monate nach events.starts_at (Quelle der Wahrheit ist die DB, nicht das Frontend)
 * - Bewerbungen mit Status „rejected“: 6 Monate nach der Absage (status_changed_at, per Trigger gepflegt;
 *   Altfälle ohne Zeitstempel ab created_at, also nie später als zugesagt). Rückzug/Ausscheiden: manuell.
 */

type ApiRequest = { method?: string; headers: Record<string, string | string[] | undefined> };
type ApiResponse = {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
};

const isAuthorized = (req: ApiRequest, secret: string) => {
  const raw = req.headers['authorization'];
  const header = Array.isArray(raw) ? raw[0] : raw;
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) return false;
  const a = Buffer.from(header.slice('Bearer '.length).trim(), 'utf8');
  const b = Buffer.from(secret, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
};

const tableExists = async (name: string) => {
  const r = await getPool().query('SELECT to_regclass($1) IS NOT NULL AS ok', [`public.${name}`]);
  return r.rows[0]?.ok === true;
};

/** Spalten + Trigger aus db/migrations/006_retention.sql, idempotent. */
const ensureApplicationsRetentionSchema = async () => {
  const pool = getPool();
  await pool.query(`ALTER TABLE applications
    ADD COLUMN IF NOT EXISTS parental_consent_timestamp TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMPTZ`);
  await pool.query(`CREATE OR REPLACE FUNCTION applications_touch_status_changed_at() RETURNS trigger AS $$
    BEGIN
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        NEW.status_changed_at := NOW();
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql`);
  const trigger = await pool.query(
    `SELECT 1 FROM pg_trigger WHERE tgname = 'trg_applications_status_changed_at' AND NOT tgisinternal`,
  );
  if (trigger.rowCount === 0) {
    await pool.query(`CREATE TRIGGER trg_applications_status_changed_at
      BEFORE UPDATE OF status ON applications
      FOR EACH ROW EXECUTE FUNCTION applications_touch_status_changed_at()`);
  }
  // Absagen aus der Zeit vor dem Trigger: Absagedatum unbekannt, frühestmögliches Datum (Eingang) verwenden,
  // damit die Frist „spätestens 6 Monate nach der Absage“ eingehalten wird.
  await pool.query(
    `UPDATE applications SET status_changed_at = created_at WHERE status = 'rejected' AND status_changed_at IS NULL`,
  );
};

const cleanup = async () => {
  const pool = getPool();
  const result = { contactRequests: 0, eventRegistrations: 0, applications: 0, rateLimits: 0 };

  if (await tableExists('rate_limits')) {
    const r = await pool.query('DELETE FROM rate_limits WHERE reset_at < NOW()');
    result.rateLimits = r.rowCount ?? 0;
  }

  if (await tableExists('contact_requests')) {
    const r = await pool.query(`DELETE FROM contact_requests WHERE created_at < NOW() - INTERVAL '6 months'`);
    result.contactRequests = r.rowCount ?? 0;
  }

  if (await tableExists('event_registrations')) {
    const r = await pool.query(
      `DELETE FROM event_registrations r
        USING events e
        WHERE e.id = r.event_id AND e.starts_at < NOW() - INTERVAL '3 months'`,
    );
    result.eventRegistrations = r.rowCount ?? 0;
  }

  if (await tableExists('applications')) {
    await ensureApplicationsRetentionSchema();
    const r = await pool.query(
      `DELETE FROM applications
        WHERE status = 'rejected'
          AND status_changed_at < NOW() - INTERVAL '6 months'`,
    );
    result.applications = r.rowCount ?? 0;
  }

  return result;
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const secret = process.env.CRON_SECRET?.trim() ?? '';
  if (!secret) {
    return res.status(503).json({ message: 'CRON_SECRET ist nicht gesetzt; Löschlauf deaktiviert.' });
  }
  if (!isAuthorized(req, secret)) {
    res.setHeader('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ message: 'Nicht autorisiert.' });
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ message: 'Methode nicht erlaubt.' });
  }

  try {
    const deleted = await cleanup();
    console.log('[cron/cleanup] gelöscht', deleted);
    return res.status(200).json({ ok: true, deleted });
  } catch (error) {
    console.error('[cron/cleanup] Fehler', error);
    return res.status(500).json({ ok: false, message: 'Löschlauf fehlgeschlagen.' });
  }
}
