import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/lib/routes';

const navLinks = [
  { href: ROUTES.aktionen, label: 'Aktionen' },
  { href: ROUTES.ueberUns, label: 'Über uns' },
  { href: ROUTES.mitmachen, label: 'Mitmachen' },
  { href: ROUTES.galerie, label: 'Galerie' },
  { href: ROUTES.kontakt, label: 'Kontakt' },
  { href: ROUTES.admin, label: 'Admin' },
  { href: ROUTES.news, label: 'News' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll(); // sync with the initial scroll position (e.g. after reload mid-page)
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setOpen(false); }, [location.pathname]);
  // Also close when the link points to the current page (pathname does not change then).
  const closeMenu = () => setOpen(false);

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled
          ? 'bg-white/90 backdrop-blur-md border-b-2 border-black shadow-[0_2px_0_#000]'
          : 'bg-transparent'
      )}
    >
      <nav className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between">
        <Link
          to={ROUTES.home}
          className="flex items-center gap-2.5 font-extrabold text-lg tracking-tight hover:opacity-80 transition-opacity"
        >
          <Logo size={36} />
          <span className="hidden sm:inline">Jufo Grafing</span>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              to={link.href}
              aria-current={location.pathname === link.href ? 'page' : undefined}
              className={cn(
                'text-sm font-semibold transition-colors',
                location.pathname === link.href
                  ? 'text-black underline decoration-2 underline-offset-4'
                  : 'text-black/60 hover:text-black'
              )}
            >
              {link.label}
            </Link>
          ))}
          <Button asChild variant="accent" size="sm">
            <Link to={ROUTES.mitmachen}>Jetzt mitmachen</Link>
          </Button>
        </div>

        <button
          type="button"
          className="md:hidden p-2 rounded-lg hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black transition-colors"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? "Menü schließen" : "Menü öffnen"}
          aria-controls={open ? 'mobile-menu' : undefined}
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="md:hidden bg-white border-t-2 border-black px-6 py-4 flex flex-col gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              to={link.href}
              onClick={closeMenu}
              aria-current={location.pathname === link.href ? 'page' : undefined}
              className={cn(
                'text-base font-semibold py-3 border-b border-black/10 flex items-center justify-between',
                location.pathname === link.href ? 'text-black' : 'text-black/70'
              )}
            >
              {link.label}
              {location.pathname === link.href && (
                <span className="w-2 h-2 rounded-full bg-brand-yellow border border-black" />
              )}
            </Link>
          ))}
          <Button asChild variant="accent" className="w-full mt-3">
            <Link to={ROUTES.mitmachen} onClick={closeMenu}>Jetzt mitmachen</Link>
          </Button>
        </div>
      )}
    </header>
  );
}
