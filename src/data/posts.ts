export type PostStatus = 'draft' | 'published';

export type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image: string;
  published_at: string | null;
  author: string;
  status: PostStatus;
  created_at: string;
  updated_at: string;
};

const STORAGE_KEY = 'jufo_posts';

const seedPosts: Post[] = [
  {
    id: '1',
    title: 'Jugendbeteiligung 2026 gestartet',
    slug: 'jugendbeteiligung-2026-gestartet',
    excerpt: 'Mit neuen Workshops und Mitmachformaten startet das Jugendforum in das Jahr 2026.',
    content:
      'Wir starten mit frischen Ideen in das neue Jahr. In mehreren Workshops sammeln wir eure Vorschläge für Grafing und setzen erste Projekte direkt gemeinsam um.',
    cover_image:
      '/images/unsplash/photo-1521737604893-d14cc237f11d-w1200.webp',
    published_at: '2026-04-10T09:30:00.000Z',
    author: 'JuFo Team',
    status: 'published',
    created_at: '2026-04-07T09:00:00.000Z',
    updated_at: '2026-04-10T09:30:00.000Z',
  },
];

/** Route-safe slug: lowercase letters, digits and single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const isNullableString = (value: unknown) => value === null || typeof value === 'string';

function isPost(value: unknown): value is Post {
  if (typeof value !== 'object' || value === null) return false;
  const p = value as Record<string, unknown>;
  return (
    ['id', 'title', 'slug', 'excerpt', 'content', 'cover_image', 'author', 'created_at', 'updated_at'].every(
      (key) => typeof p[key] === 'string'
    ) &&
    isNullableString(p.published_at) &&
    (p.status === 'draft' || p.status === 'published')
  );
}

function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null; // access can throw when storage is blocked
  }
}

/**
 * Reads posts without side effects (safe during render). Missing, blocked or malformed
 * storage falls back to the seed posts; invalid entries are skipped.
 */
export function getPosts(): Post[] {
  let raw: string | null;
  try {
    raw = getStorage()?.getItem(STORAGE_KEY) ?? null;
  } catch {
    return seedPosts;
  }
  if (!raw) return seedPosts;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return seedPosts;
    // Ältere Browser-Speicherstände verweisen beim Beispielbeitrag noch auf ein extern gehostetes
    // Titelbild. Beim Lesen auf die lokal ausgelieferte Datei umstellen (ohne Schreiben, render-sicher),
    // damit kein Request an einen Drittanbieter entsteht.
    return parsed.filter(isPost).map((post) => {
      const seed = seedPosts.find((s) => s.id === post.id && s.slug === post.slug);
      return seed && /^https?:\/\//.test(post.cover_image) && post.cover_image !== seed.cover_image
        ? { ...post, cover_image: seed.cover_image }
        : post;
    });
  } catch {
    return seedPosts;
  }
}

export type SaveResult = { ok: true } | { ok: false; error: string };

/** Validates and stores a post. Never throws; returns a German error message on failure. */
export function upsertPost(post: Post): SaveResult {
  if (!SLUG_PATTERN.test(post.slug)) {
    return { ok: false, error: 'Der Slug darf nur Kleinbuchstaben, Ziffern und einzelne Bindestriche enthalten.' };
  }

  const posts = getPosts();
  if (posts.some((p) => p.slug === post.slug && p.id !== post.id)) {
    return { ok: false, error: `Der Slug „${post.slug}“ wird bereits von einem anderen Beitrag verwendet.` };
  }

  const exists = posts.some((p) => p.id === post.id);
  const next = exists ? posts.map((p) => (p.id === post.id ? post : p)) : [post, ...posts];

  const storage = getStorage();
  if (!storage) return { ok: false, error: 'Der Browser-Speicher ist nicht verfügbar. Änderungen wurden nicht gespeichert.' };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(next));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Speichern fehlgeschlagen (Browser-Speicher voll oder blockiert).' };
  }
}

export function getPostBySlug(slug: string) {
  return getPosts().find((post) => post.slug === slug);
}

/** Parsed publication date, or null when missing or invalid. */
export function getPublishedDate(post: Post): Date | null {
  if (!post.published_at) return null;
  const date = new Date(post.published_at);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatPublishedDate(post: Post): string | null {
  return getPublishedDate(post)?.toLocaleDateString('de-DE') ?? null;
}

export function getPublishedPosts() {
  return getPosts()
    .filter((post) => post.status === 'published' && getPublishedDate(post) !== null)
    .sort((a, b) => getPublishedDate(b)!.getTime() - getPublishedDate(a)!.getTime());
}

export function getLatestPublishedPosts(limit = 3) {
  return getPublishedPosts().slice(0, limit);
}
