-- For databases created with the earlier 003_applications.sql:
-- consent must be supplied explicitly, and ip_hash is optional (only stored as keyed HMAC).
ALTER TABLE applications ALTER COLUMN consent DROP DEFAULT;
ALTER TABLE applications ALTER COLUMN ip_hash DROP NOT NULL;
CREATE INDEX IF NOT EXISTS idx_applications_created_at_id
  ON applications(created_at DESC, id DESC);
