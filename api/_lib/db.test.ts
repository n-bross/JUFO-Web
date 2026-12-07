import { describe, expect, it } from 'vitest';
import { normalizeConnectionString } from './db.js';

describe('normalizeConnectionString', () => {
  it('leaves the URL untouched outside production', () => {
    const url = 'postgresql://u:p@localhost:5432/jufo?sslmode=disable';
    expect(normalizeConnectionString(url, false)).toBe(url);
  });

  it('rejects URLs that disable TLS in production', () => {
    expect(() => normalizeConnectionString('postgresql://u:p@db/jufo?sslmode=disable', true)).toThrow();
    expect(() => normalizeConnectionString('postgresql://u:p@db/jufo?ssl=false', true)).toThrow();
  });

  it('strips SSL parameters that would replace the configured CA or verification', () => {
    const result = normalizeConnectionString('postgresql://u:p@db/jufo?sslmode=require&sslrootcert=/tmp/x&application_name=web', true);
    expect(result).toBe('postgresql://u:p@db/jufo?application_name=web');
  });
});
