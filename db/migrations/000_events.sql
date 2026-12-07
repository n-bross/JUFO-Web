-- Events must exist before 001_event_registrations.sql (foreign key target).
-- Capacity, closure and deadline live here so the registration API can enforce them.
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  registration_deadline TIMESTAMPTZ,
  capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
  registration_open BOOLEAN NOT NULL DEFAULT FALSE
);

-- Seed with the events published in src/data/events.ts (times in Europe/Berlin).
INSERT INTO events (id, title, starts_at, capacity, registration_open) VALUES
  ('stadtrat-besuch-2026', 'Stadtrat-Besuch', TIMESTAMPTZ '2026-06-10 18:00 Europe/Berlin', 20, TRUE),
  ('workshop-mein-grafing', 'Workshop: Mein Grafing 2030', TIMESTAMPTZ '2026-06-24 15:00 Europe/Berlin', 25, TRUE),
  ('sommerfest-2026', 'Sommerfest am See', TIMESTAMPTZ '2026-07-12 14:00 Europe/Berlin', 150, TRUE),
  ('basketball-turnier-2026', '3×3 Basketball-Turnier', TIMESTAMPTZ '2026-07-26 10:00 Europe/Berlin', 48, TRUE),
  ('jugendnacht-2026', 'Jugendnacht Grafing', TIMESTAMPTZ '2026-09-05 20:00 Europe/Berlin', 200, FALSE),
  ('planspiel-lokalpolitik', 'Planspiel: Lokalpolitik', TIMESTAMPTZ '2026-10-17 09:00 Europe/Berlin', 30, FALSE)
ON CONFLICT (id) DO NOTHING;
