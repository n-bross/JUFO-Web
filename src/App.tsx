import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { ROUTES } from '@/lib/routes';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import LandingPage from '@/features/landing/LandingPage';
import AktionenPage from '@/features/aktionen/AktionenPage';
import UeberUnsPage from '@/features/ueber-uns/UeberUnsPage';
import MitmachenPage from '@/features/mitmachen/MitmachenPage';
import KontaktPage from '@/features/kontakt/KontaktPage';
import ImpressumPage from '@/features/legal/ImpressumPage';
import DatenschutzPage from '@/features/legal/DatenschutzPage';
import { BarrierefreiheitPage, FAQPage, TerminePage, TeamPage, ProtokollePage, PartnerPage, ContentRoadmapPage } from '@/features/info/InfoPages';
import GaleriePage from '@/features/galerie/GaleriePage';
import AdminPage from '@/features/admin/AdminPage';
import NewsPage from '@/features/news/NewsPage';
import NewsDetailPage from '@/features/news/NewsDetailPage';
import AdminPostsPage from '@/features/admin/posts/AdminPostsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

function NotFoundPage() {
  return (
    <section className="max-w-2xl mx-auto px-6 pt-32 pb-20 text-center space-y-4">
      <h1 className="text-4xl font-extrabold">Seite nicht gefunden</h1>
      <p className="text-black/70">Diese Adresse gibt es (nicht mehr). Vielleicht hat sich ein Tippfehler eingeschlichen?</p>
      <Link to={ROUTES.home} className="inline-block font-bold underline">Zur Startseite</Link>
    </section>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      {/* Honour the OS "reduce motion" setting for all Framer Motion animations. */}
      <MotionConfig reducedMotion="user">
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route path={ROUTES.home} element={<LandingPage />} />
            <Route path={ROUTES.aktionen} element={<AktionenPage />} />
            <Route path={ROUTES.ueberUns} element={<UeberUnsPage />} />
            <Route path={ROUTES.mitmachen} element={<MitmachenPage />} />
            <Route path={ROUTES.kontakt} element={<KontaktPage />} />
            <Route path={ROUTES.galerie} element={<GaleriePage />} />
            <Route path={ROUTES.admin} element={<AdminPage />} />
            <Route path={ROUTES.impressum} element={<ImpressumPage />} />
            <Route path={ROUTES.datenschutz} element={<DatenschutzPage />} />
            <Route path={ROUTES.barrierefreiheit} element={<BarrierefreiheitPage />} />
            <Route path={ROUTES.faq} element={<FAQPage />} />
            <Route path={ROUTES.termine} element={<TerminePage />} />
            <Route path={ROUTES.team} element={<TeamPage />} />
            <Route path={ROUTES.protokolle} element={<ProtokollePage />} />
            <Route path={ROUTES.partner} element={<PartnerPage />} />
            <Route path={ROUTES.contentRoadmap} element={<ContentRoadmapPage />} />
            <Route path={ROUTES.news} element={<NewsPage />} />
            <Route path={ROUTES.newsDetail} element={<NewsDetailPage />} />
            <Route path={ROUTES.adminPosts} element={<AdminPostsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
      </MotionConfig>
    </BrowserRouter>
  );
}
