/** Route paths shared by the router and all internal links. */
export const ROUTES = {
  home: '/',
  aktionen: '/aktionen',
  ueberUns: '/ueber-uns',
  mitmachen: '/mitmachen',
  kontakt: '/kontakt',
  galerie: '/galerie',
  admin: '/admin',
  adminPosts: '/admin/posts',
  impressum: '/impressum',
  datenschutz: '/datenschutz',
  barrierefreiheit: '/barrierefreiheit',
  faq: '/faq',
  termine: '/termine',
  team: '/team',
  protokolle: '/protokolle',
  partner: '/partner',
  contentRoadmap: '/content-roadmap',
  news: '/news',
  newsDetail: '/news/:slug',
} as const;

/** Detail URL for a post; the slug is encoded as a single path segment. */
export const newsDetailPath = (slug: string) => `/news/${encodeURIComponent(slug)}`;
