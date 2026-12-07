import { Pool } from 'pg';

let pool;

// Connection-string parameters that would override the `ssl` option below.
// node-postgres lets SSL settings parsed from the URL win over the separate `ssl` config.
const SSL_URL_PARAMS = ['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'sslpassword', 'sslaccept', 'uselibpqcompat'];

/**
 * In production the TLS policy comes only from env (DATABASE_SSL_*). A URL that tries to
 * disable TLS is rejected; other SSL parameters are removed so they cannot replace the CA
 * or verification settings.
 */
export function normalizeConnectionString(connectionString, isProduction) {
  if (!isProduction) return connectionString;

  const url = new URL(connectionString);
  const sslmode = url.searchParams.get('sslmode');
  const ssl = url.searchParams.get('ssl');
  if (sslmode === 'disable' || sslmode === 'allow' || sslmode === 'prefer' || ssl === 'false' || ssl === '0') {
    throw Object.assign(new Error('DATABASE_URL darf TLS in Produktion nicht abschwächen (sslmode/ssl entfernen).'), {
      code: 'DATABASE_URL_INSECURE_TLS',
    });
  }
  for (const param of SSL_URL_PARAMS) url.searchParams.delete(param);
  return url.toString();
}

export function getPool() {
  if (!process.env.DATABASE_URL) {
    throw Object.assign(new Error('DATABASE_URL ist nicht gesetzt.'), { code: 'DATABASE_URL_MISSING' });
  }

  if (!pool) {
    const isProduction = process.env.NODE_ENV === 'production';
    const sslConfig = isProduction
      ? {
          rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false',
          ...(process.env.DATABASE_SSL_CA ? { ca: process.env.DATABASE_SSL_CA } : {}),
        }
      : undefined;

    pool = new Pool({
      connectionString: normalizeConnectionString(process.env.DATABASE_URL, isProduction),
      ssl: sslConfig,
    });

    // Idle clients can error (DB restart, network drop). Without a listener Node would crash.
    pool.on('error', (error) => {
      console.error('postgres pool error', { code: error?.code, message: error?.message });
    });
  }

  return pool;
}
