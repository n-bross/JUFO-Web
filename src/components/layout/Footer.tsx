import { Link } from 'react-router-dom';
import { Instagram, Mail, MessageCircle } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { ROUTES } from '@/lib/routes';
import { contact, instagramUrl, mailtoUrl } from '@/data/organization';

const navLinks = [
  { href: ROUTES.aktionen, label: 'Aktionen' },
  { href: ROUTES.ueberUns, label: 'Über uns' },
  { href: ROUTES.mitmachen, label: 'Mitmachen' },
  { href: ROUTES.galerie, label: 'Galerie' },
  { href: ROUTES.kontakt, label: 'Kontakt' },
];

const infoLinks = [
  { href: ROUTES.termine, label: 'Termine/Kalender' },
  { href: ROUTES.team, label: 'Team/Ansprechpersonen' },
  { href: ROUTES.protokolle, label: 'Protokolle/Transparenz' },
  { href: ROUTES.partner, label: 'Partner/Sponsoren' },
  { href: ROUTES.faq, label: 'FAQ' },
  { href: ROUTES.contentRoadmap, label: 'Content-Roadmap' },
];

const legalLinks = [
  { href: ROUTES.impressum, label: 'Impressum' },
  { href: ROUTES.datenschutz, label: 'Datenschutz' },
  { href: ROUTES.barrierefreiheit, label: 'Barrierefreiheit' },
];

export function Footer() {
  return (
    <footer className="bg-brand-yellow border-t-2 border-black">
      <div className="max-w-[1200px] mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-3">
            <Link to={ROUTES.home} className="flex items-center gap-2.5">
              <Logo size={36} />
              <span className="font-extrabold text-lg">Jufo Grafing</span>
            </Link>
            <p className="text-sm text-black/70 max-w-[240px] leading-relaxed">
              Deine Stimme für Grafing – Jugendpolitik, Events und Mitgestaltung.
            </p>
          </div>

          <div>
            <h4 className="font-extrabold text-sm mb-4 uppercase tracking-wider">Navigation</h4>
            <ul className="space-y-2">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-sm font-medium hover:underline underline-offset-4 decoration-2">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-extrabold text-sm mb-4 uppercase tracking-wider">Infos</h4>
            <ul className="space-y-2">
              {infoLinks.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-sm font-medium hover:underline underline-offset-4 decoration-2">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-extrabold text-sm mb-4 uppercase tracking-wider">Kontakt</h4>
            <p className="text-sm text-black/70 mb-4">{contact.email} · Instagram @{contact.instagramHandle}</p>
            <div className="flex gap-3 mb-4">
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-black text-brand-yellow rounded-full flex items-center justify-center hover:scale-110 transition-transform border-2 border-black" aria-label="Instagram">
                <Instagram className="w-4 h-4" />
              </a>
              <a href={mailtoUrl} className="w-10 h-10 bg-black text-brand-yellow rounded-full flex items-center justify-center hover:scale-110 transition-transform border-2 border-black" aria-label="E-Mail">
                <Mail className="w-4 h-4" />
              </a>
              {contact.whatsappUrl && (
                <a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer" className="w-10 h-10 bg-black text-brand-yellow rounded-full flex items-center justify-center hover:scale-110 transition-transform border-2 border-black" aria-label="WhatsApp">
                  <MessageCircle className="w-4 h-4" />
                </a>
              )}
            </div>
            <ul className="space-y-1">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-sm font-semibold underline underline-offset-4 decoration-2">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t-2 border-black/20 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-black/60 font-medium">
          <span>© {new Date().getFullYear()} Jugendforum Grafing. Alle Rechte vorbehalten.</span>
          <span>Kontakt: {contact.email}</span>
          <span>Bildrechte: Alle Fotos sind den jeweiligen Fotograf:innen in der Galerie zugeordnet.</span>
        </div>
      </div>
    </footer>
  );
}
