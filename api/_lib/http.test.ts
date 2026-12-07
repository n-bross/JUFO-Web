import { describe, expect, it, vi } from 'vitest';

const query = vi.fn();
vi.mock('./db.js', () => ({ getPool: () => ({ query }) }));

const { ServiceUnavailableError, consumeRateLimit, describeError } = await import('./http.js');

describe('consumeRateLimit', () => {
  it('fails closed with ServiceUnavailableError when the rate_limits table is missing', async () => {
    query.mockRejectedValueOnce(Object.assign(new Error('relation "rate_limits" does not exist'), { code: '42P01' }));
    await expect(consumeRateLimit('contact', '1.2.3.4', 5, 1000)).rejects.toBeInstanceOf(ServiceUnavailableError);
  });

  it('allows requests up to the limit and blocks above it', async () => {
    query.mockResolvedValueOnce({ rows: [{ count: 5 }], rowCount: 1 });
    await expect(consumeRateLimit('contact', '1.2.3.4', 5, 1000)).resolves.toBe(true);
    query.mockResolvedValueOnce({ rows: [{ count: 6 }], rowCount: 1 });
    await expect(consumeRateLimit('contact', '1.2.3.4', 5, 1000)).resolves.toBe(false);
  });
});

describe('describeError', () => {
  it('logs code and type but never the message text', () => {
    const error = Object.assign(new Error('Key (email)=(secret@example.com) already exists'), { code: '23505' });
    expect(describeError(error)).toEqual({ code: '23505', name: 'Error' });
    expect(JSON.stringify(describeError(error))).not.toContain('secret@example.com');
  });
});
