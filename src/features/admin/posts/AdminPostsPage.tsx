import { FormEvent, useMemo, useState } from 'react';
import { getPosts, Post, PostStatus, SLUG_PATTERN, upsertPost } from '@/data/posts';

type FormState = Pick<Post, 'title' | 'slug' | 'excerpt' | 'content' | 'cover_image' | 'author' | 'status'>;

const initialForm: FormState = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  cover_image: '',
  author: '',
  status: 'draft',
};

const inputFields = [
  { key: 'title', label: 'Titel', required: true },
  { key: 'slug', label: 'Slug (URL-Teil, z. B. sommerfest-2026)', required: true },
  { key: 'author', label: 'Autor:in', required: true },
  { key: 'cover_image', label: 'Titelbild-URL (optional)', required: false },
] as const;

const statusLabels: Record<PostStatus, string> = { draft: 'Entwurf', published: 'Veröffentlicht' };
const inputClass = 'w-full border-2 border-black rounded-lg px-3 py-2';

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<Post[]>(() => getPosts());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(initialForm);
  const [error, setError] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...posts].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()),
    [posts]
  );

  const reset = () => {
    setEditingId(null);
    setForm(initialForm);
    setError(null);
  };

  /** Shared save path: only refreshes the list after a successful write. */
  const save = (post: Post): boolean => {
    const result = upsertPost(post);
    if (!result.ok) {
      setError(result.error);
      return false;
    }
    setError(null);
    setPosts(getPosts());
    return true;
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const previous = posts.find((p) => p.id === editingId);
    const slug = form.slug.trim();

    if (!SLUG_PATTERN.test(slug)) {
      setError('Der Slug darf nur Kleinbuchstaben, Ziffern und einzelne Bindestriche enthalten.');
      return;
    }

    const next: Post = {
      id: editingId ?? crypto.randomUUID(),
      title: form.title.trim(),
      slug,
      excerpt: form.excerpt,
      content: form.content,
      cover_image: form.cover_image.trim(),
      author: form.author.trim(),
      status: form.status,
      published_at: form.status === 'published' ? previous?.published_at ?? now : null,
      created_at: previous?.created_at ?? now,
      updated_at: now,
    };

    if (save(next)) reset();
  };

  const publishNow = (post: Post) => {
    const now = new Date().toISOString();
    save({ ...post, status: 'published', published_at: now, updated_at: now });
  };

  const editPost = (post: Post) => {
    setEditingId(post.id);
    setError(null);
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      cover_image: post.cover_image,
      author: post.author,
      status: post.status,
    });
  };

  return (
    <section className="max-w-[1100px] mx-auto px-6 pt-28 pb-20 grid md:grid-cols-[1.1fr_1fr] gap-8">
      <div>
        <h1 className="text-4xl font-extrabold mb-2">Admin · Posts</h1>
        <p className="text-black/60 mb-4">Erstellen, bearbeiten und veröffentlichen.</p>
        <p className="mb-8 rounded-lg border-2 border-orange-400 bg-orange-50 px-3 py-2 text-sm text-orange-900">
          Demo: Beiträge werden nur im Speicher dieses Browsers abgelegt und sind für andere Besucher:innen nicht sichtbar.
        </p>

        <form onSubmit={onSubmit} className="space-y-4 border-2 border-black rounded-2xl p-5">
          {inputFields.map((field) => (
            <div key={field.key}>
              <label htmlFor={`post-${field.key}`} className="block text-xs font-bold mb-1 uppercase tracking-wider">
                {field.label}
              </label>
              <input
                id={`post-${field.key}`}
                required={field.required}
                value={form[field.key]}
                onChange={(e) => setForm((old) => ({ ...old, [field.key]: e.target.value }))}
                className={inputClass}
              />
            </div>
          ))}
          <div>
            <label htmlFor="post-excerpt" className="block text-xs font-bold mb-1 uppercase tracking-wider">Kurzbeschreibung</label>
            <textarea id="post-excerpt" required value={form.excerpt} onChange={(e) => setForm((old) => ({ ...old, excerpt: e.target.value }))} className={`${inputClass} min-h-20`} />
          </div>
          <div>
            <label htmlFor="post-content" className="block text-xs font-bold mb-1 uppercase tracking-wider">Inhalt</label>
            <textarea id="post-content" required value={form.content} onChange={(e) => setForm((old) => ({ ...old, content: e.target.value }))} className={`${inputClass} min-h-40`} />
          </div>

          <fieldset className="flex gap-2">
            <legend className="sr-only">Status</legend>
            {(['draft', 'published'] as PostStatus[]).map((status) => (
              <label
                key={status}
                className={`px-3 py-2 rounded-lg border-2 border-black font-semibold cursor-pointer flex items-center gap-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-black ${form.status === status ? 'bg-brand-yellow' : 'bg-white'}`}
              >
                <input
                  type="radio"
                  name="post-status"
                  value={status}
                  checked={form.status === status}
                  onChange={() => setForm((old) => ({ ...old, status }))}
                  className="accent-black"
                />
                {statusLabels[status]}
              </label>
            ))}
          </fieldset>

          {error && (
            <p role="alert" className="rounded-lg border-2 border-red-500 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button type="submit" className="px-4 py-2 border-2 border-black rounded-lg font-bold bg-brand-yellow">{editingId ? 'Aktualisieren' : 'Post erstellen'}</button>
            {editingId && <button type="button" onClick={reset} className="px-4 py-2 border-2 border-black rounded-lg">Abbrechen</button>}
          </div>
        </form>
      </div>

      <div className="space-y-3">
        {sorted.map((post) => (
          <article key={post.id} className="border-2 border-black rounded-xl p-4 bg-white">
            <p className="text-xs uppercase text-black/60">{statusLabels[post.status]}</p>
            <h2 className="font-extrabold text-xl mt-1">{post.title}</h2>
            <p className="text-sm text-black/70 mt-2">/{post.slug}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => editPost(post)} className="px-3 py-1.5 border-2 border-black rounded-lg text-sm font-semibold">Bearbeiten</button>
              {/* Quick-publish is hidden for the post open in the editor; use the editor's status there. */}
              {post.status !== 'published' && post.id !== editingId && (
                <button
                  type="button"
                  onClick={() => publishNow(post)}
                  className="px-3 py-1.5 border-2 border-black rounded-lg text-sm font-semibold bg-brand-yellow"
                >
                  Veröffentlichen
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
