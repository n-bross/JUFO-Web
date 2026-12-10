<div align="center">

# 🐻 JUFO-Web — Jugendforum Grafing

**Offizielle Full-Stack-Webplattform & digitales Vereinsportal für das Jugendforum Grafing**

[![React 18](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript_5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6](https://img.shields.io/badge/Vite_6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Vercel](https://img.shields.io/badge/Vercel_Serverless-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)

</div>

---

## 🎯 Überblick

**JUFO-Web** ist die zentrale Webanwendung für das **Jugendforum Grafing**. Sie verbindet eine moderne, barrierearme öffentliche Vereins-Website mit Serverless-API-Endpunkten (PostgreSQL + Resend) sowie einem Admin-Bereich (derzeit Demo mit Beispieldaten, siehe unten) für Event-Anmeldungen, Redaktionsbeiträge und Turnierplanung.

### ✨ Kernfunktionen

- **📅 Aktionen & Event-Anmeldung:** Übersicht aktueller Jugendforum-Veranstaltungen mit direkter Online-Anmeldung, serverseitiger Kapazitäts-/Fristprüfung, Live-Restplätzen und Dublettenprüfung (`GET / POST /api/event-registrations`).
- **🤝 Mitmachen & Mitgliedsanträge:** Mehrstufiges Bewerbungsformular mit serverseitiger Validierung, DSGVO-Consent-Protokollierung (optionaler HMAC-IP-Nachweis) und geschütztem Admin-Abruf (`GET / POST /api/applications`).
- **📬 Kontaktformular mit Spam- & Rate-Limit-Schutz:** Integrierter Honeypot, instanzübergreifendes Rate-Limiting (PostgreSQL), Persistierung in PostgreSQL und automatische E-Mail-Benachrichtigung über die **Resend API** (`POST /api/contact`).
- **🖼️ Kategorisierte Mediengalerie & News-System:** Filterbare Galerie mit Lightbox-Ansicht sowie ein Redaktionssystem für Neuigkeiten und Rückblicke.
- **🛠️ Admin-Bereich & Turnierplaner:** Verwaltung von Anmeldungen (inkl. CSV-/JSON-Export), Beitrags-CRUD sowie automatische Team- und Spielplan-Generierung (Single-Elimination & Gruppenphase).

---

## 🏗️ Projektstruktur

```text
JUFO-Web/
├── api/                         # Vercel Serverless API Functions (Node.js / TypeScript)
│   ├── applications.ts          # Mitgliedsanträge (POST öffentlich, GET mit Admin-Bearer-Token)
│   ├── contact.ts               # Kontaktformular mit Rate-Limiting, Honeypot & Resend-Mail
│   ├── event-registrations.ts   # Event-Anmeldungen mit Kapazitäts-, Frist- & Dublettenprüfung
│   └── _lib/                    # Geteilte Helfer (kein eigener Endpunkt): DB-Pool mit TLS, Client-IP, Rate-Limit
├── db/migrations/               # SQL-Schemata für Events, Kontaktanfragen & Bewerbungen
├── src/
│   ├── components/              # Wiederverwendbare UI- & Layout-Komponenten (Navbar, Footer, Cards)
│   ├── features/                # Feature-Module (landing, aktionen, galerie, news, mitmachen, kontakt, admin)
│   ├── data/                    # Statische Initialdaten & Content-Modelle
│   ├── server/                  # Geteilte Validierungslogik für API-Payloads
│   └── types/                   # TypeScript-Domänentypen
└── vercel.json                  # Routing- & Deployment-Konfiguration
```

---

## 🚀 Lokale Entwicklung & Setup

### 1. Abhängigkeiten installieren

```bash
npm install
```

### 2. Umgebungsvariablen konfigurieren

Erstelle eine `.env.local`-Datei im Projektwurzelverzeichnis:

```dotenv
DATABASE_URL="postgresql://user:password@localhost:5432/jufo"
ADMIN_API_TOKEN="dein-sicheres-admin-token"
RESEND_API_KEY="re_..."
CONTACT_TEAM_EMAIL="team@jugendforum-grafing.de"
CONTACT_FROM_EMAIL="Kontaktformular <noreply@jugendforum-grafing.de>"  # verifizierter Resend-Absender, sonst keine Benachrichtigung
IP_HASH_SECRET="langes-zufälliges-geheimnis"  # optional: HMAC für IP-Nachweis/Rate-Limit-Schlüssel; ohne Secret wird kein IP-Hash gespeichert
CRON_SECRET="langes-zufälliges-geheimnis"  # für den täglichen Löschlauf /api/cron/cleanup (ohne Secret: 503, keine automatische Löschung)
# optional:
# TRUST_PROXY_FORWARDED_FOR="true"            # nur hinter einem Proxy, der X-Forwarded-For überschreibt (Vercel: nicht nötig)
# CONTACT_RATE_LIMIT_MAX=5 / CONTACT_RATE_LIMIT_WINDOW_MS=600000
# APPLICATION_RATE_LIMIT_MAX=5 / APPLICATION_RATE_LIMIT_WINDOW_MS=3600000
```

### 3. Datenbank-Migrationen einspielen

```bash
for f in db/migrations/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
```

Die Migrationen laufen in Dateireihenfolge (`000_events.sql` zuerst) und sind idempotent. Die API legt keine Tabellen mehr selbst an – Migrationen müssen vor dem Deployment eingespielt sein.

### 4. Entwicklungsserver starten

```bash
npm run dev
```

Für einen Produktions-Build inklusive TypeScript-Prüfung:

```bash
npm run build   # inkl. Typecheck von App, Vite-Config und API
npm run lint
npm test        # Vitest
```

---

## 🌿 Branches: dev → main

- `dev` ist der Arbeitsbranch. Hier wird direkt gepusht. Jeder Push startet die CI (`.github/workflows/ci.yml`: Lint, Tests, Rechtstexte, Build) und Vercel baut eine Preview-Seite zum Ausprobieren.
- `main` ist die Produktion (jufo-web.vercel.app). Direktes Pushen ist gesperrt. Änderungen kommen nur per Pull Request `dev → main`, und der lässt sich erst mergen, wenn der Check `test` grün ist. Merge-Methode: „Create a merge commit“.

```bash
git switch dev && git pull
# ... ändern, lokal prüfen: npm run lint && npm test && npm run build
git push                                   # CI + Preview
gh pr create --base main --head dev --fill # wenn dev gut ist
gh pr merge --merge --auto                 # mergt automatisch, sobald die CI grün ist
```

## 🔒 Sicherheit & Datenschutz

- **Authentifizierung:** Der Abruf gespeicherter Bewerbungen (`GET /api/applications`) ist durch ein Bearer-Token (`ADMIN_API_TOKEN`) mit konstant-zeitlichem Vergleich (`crypto.timingSafeEqual`) geschützt.
- **Admin-Oberfläche:** `/admin` und `/admin/posts` sind derzeit **Demos** – die Rolle liegt nur im Browser (kein Zugriffsschutz), die Anmeldungsübersicht zeigt Beispieldaten und News werden nur im `localStorage` des jeweiligen Browsers gespeichert.
- **DSGVO-Sparsamkeit:** IP-Adressen werden nur als HMAC-SHA-256 (mit `IP_HASH_SECRET`) gespeichert und nicht in Admin-Listen ausgegeben; ohne Secret wird kein IP-Hash abgelegt.
- **Datenbanksicherheit:** Alle Datenbankabfragen nutzen parametrisierte SQL-Statements (`$1, $2, ...`) über `pg.Pool`. In Produktion gilt ausschließlich die TLS-Konfiguration aus `DATABASE_SSL_*`; SSL-Parameter in `DATABASE_URL` werden entfernt, `sslmode=disable` wird abgelehnt.
