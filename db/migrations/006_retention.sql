-- Löschfristen (siehe Datenschutzerklärung) und Elterneinverständnis bei Bewerbungen.
-- Idempotent; wird zusätzlich von api/applications.ts und api/cron/cleanup.ts sichergestellt.

ALTER TABLE applications
  ADD COLUMN IF NOT EXISTS parental_consent_timestamp TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION applications_touch_status_changed_at() RETURNS trigger AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.status_changed_at := NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_applications_status_changed_at ON applications;
CREATE TRIGGER trg_applications_status_changed_at
  BEFORE UPDATE OF status ON applications
  FOR EACH ROW EXECUTE FUNCTION applications_touch_status_changed_at();
