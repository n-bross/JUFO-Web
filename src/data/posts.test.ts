import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPosts, getPublishedPosts, upsertPost, type Post } from './posts';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => void data.set(key, value)),
    removeItem: vi.fn((key: string) => void data.delete(key)),
  };
}

const post = (overrides: Partial<Post> = {}): Post => ({
  id: 'p1',
  title: 'Titel',
  slug: 'titel',
  excerpt: '',
  content: '',
  cover_image: '',
  published_at: '2026-05-01T10:00:00.000Z',
  author: 'Team',
  status: 'published',
  created_at: '2026-05-01T10:00:00.000Z',
  updated_at: '2026-05-01T10:00:00.000Z',
  ...overrides,
});

let storage: ReturnType<typeof memoryStorage>;

beforeEach(() => {
  storage = memoryStorage();
  vi.stubGlobal('window', { localStorage: storage });
});

afterEach(() => vi.unstubAllGlobals());

describe('post store', () => {
  it('reads without writing when storage is empty', () => {
    expect(getPosts().length).toBeGreaterThan(0);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('falls back to seed posts for valid-but-wrong JSON and skips invalid entries', () => {
    storage = memoryStorage({ jufo_posts: JSON.stringify([null, post()]) });
    vi.stubGlobal('window', { localStorage: storage });
    expect(getPosts()).toEqual([post()]);

    storage = memoryStorage({ jufo_posts: '{}' });
    vi.stubGlobal('window', { localStorage: storage });
    expect(getPosts().length).toBeGreaterThan(0);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('rejects duplicate slugs across different posts', () => {
    expect(upsertPost(post())).toEqual({ ok: true });
    const result = upsertPost(post({ id: 'p2', status: 'draft' }));
    expect(result.ok).toBe(false);
  });

  it('rejects slugs that are not route-safe', () => {
    expect(upsertPost(post({ slug: 'sommer#2026' })).ok).toBe(false);
  });

  it('reports storage failures instead of throwing', () => {
    storage.setItem.mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(upsertPost(post()).ok).toBe(false);
  });

  it('hides published posts with an invalid date', () => {
    storage = memoryStorage({ jufo_posts: JSON.stringify([post({ published_at: 'kaputt' })]) });
    vi.stubGlobal('window', { localStorage: storage });
    expect(getPublishedPosts()).toEqual([]);
  });
});
