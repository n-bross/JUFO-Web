import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, type Variants } from 'framer-motion';
import { ArrowRight, Users, Calendar, MapPin, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { BrandWatermark } from '@/components/ui/BrandWatermark';
import { Logo } from '@/components/ui/Logo';
import { EventCard } from '@/features/aktionen/EventCard';
import { useEvents } from '@/features/aktionen/useEvents';
import { getUpcomingEvents } from '@/data/events';
import { galleryImages } from '@/data/gallery';
import { formatPublishedDate, getLatestPublishedPosts } from '@/data/posts';
import { membership, membershipAgeRangeLabel, organization } from '@/data/organization';
import { ROUTES, newsDetailPath } from '@/lib/routes';

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55 } },
};

const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

const galleryTeaserImages = galleryImages.slice(0, 6);

const stats = [
  { value: organization.activeMembersLabel, label: 'aktive Mitglieder' },
  { value: String(organization.activitiesPerYear), label: 'Aktionen pro Jahr' },
  { value: `Seit ${organization.foundingYear}`, label: 'in Grafing aktiv' },
];

export default function LandingPage() {
  const { events } = useEvents();
  const upcomingEvents = getUpcomingEvents(events).slice(0, 3);
  // Read on mount so edits made in the post admin show up after navigating back.
  const [latestPosts] = useState(() => getLatestPublishedPosts(3));

  return (
    <div className="overflow-x-hidden">
      {/* ── Hero ─────────────────────────────────── */}
      <section className="section-with-watermark pt-28 pb-24 min-h-[90vh] flex items-center">
        <BrandWatermark className="top-8 right-[-4rem]" />
        <div className="absolute -top-[12%] -left-[18%] w-[680px] h-[680px] bg-brand-yellow rounded-full -z-10" />
        <div className="absolute top-[2%] -right-[22%] w-[780px] h-[780px] bg-brand-yellow rounded-full -z-10" />

        <div className="max-w-[1200px] mx-auto px-6 grid md:grid-cols-2 gap-12 items-center w-full">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="visible"
            className="space-y-6"
          >
            <motion.div variants={fadeUp}>
              <span className="inline-flex items-center gap-2 bg-white border-2 border-black rounded-full px-4 py-1.5 text-sm font-bold shadow-[2px_2px_0_#000]">
                <span className="w-2 h-2 bg-green-500 rounded-full motion-safe:animate-pulse" />
                Jetzt aktiv in Grafing
              </span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="text-6xl md:text-[5.5rem] font-extrabold leading-[0.95] tracking-tight text-black"
            >
              Deine<br />
              Stimme.<br />
              Dein<br />
              Grafing.
            </motion.h1>

            <motion.p variants={fadeUp} className="text-base text-black/65 max-w-sm leading-relaxed">
              Das Jugendforum Grafing vertritt die Interessen junger Menschen gegenüber der Stadtpolitik.
              Wir planen Events, setzen Projekte um und gestalten Grafing aktiv mit.
            </motion.p>

            <motion.div variants={fadeUp} className="flex items-center gap-3 flex-wrap">
              <Button asChild variant="accent" size="lg">
                <Link to={ROUTES.aktionen}>
                  Aktionen entdecken
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
              </Button>
              <Button asChild variant="primary" size="lg">
                <Link to={ROUTES.mitmachen}>Mitmachen</Link>
              </Button>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative h-[460px] hidden md:block"
          >
            <div className="absolute left-[0%] top-[12%] w-44 h-60 rounded-[1.2rem] border-4 border-black shadow-[4px_4px_0_#000] overflow-hidden rotate-[-5deg] z-20 bg-black">
              <img
                src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=400&q=80"
                className="w-full h-full object-cover"
                alt="Jugendliche"
              />
            </div>
            <div className="absolute left-[28%] top-[3%] w-48 h-64 rounded-[1.2rem] border-4 border-black shadow-[4px_4px_0_#000] overflow-hidden rotate-[6deg] z-30 bg-black">
              <img
                src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=400&q=80"
                className="w-full h-full object-cover"
                alt="Workshop"
              />
            </div>
            <div className="absolute right-[0%] top-[6%] w-44 h-60 rounded-[1.2rem] border-4 border-black shadow-[4px_4px_0_#000] overflow-hidden rotate-[-3deg] z-40 bg-black">
              <img
                src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=400&q=80"
                className="w-full h-full object-cover"
                alt="Event"
              />
            </div>
            <div className="absolute left-[38%] top-[0%] w-7 h-7 bg-brand-yellow rounded-full border-[3px] border-black z-50" />
            <div className="absolute right-[14%] bottom-[18%] w-16 h-16 bg-brand-lilac rounded-full border-4 border-black z-50" />
            <div className="absolute left-[5%] bottom-[10%] w-10 h-10 bg-brand-yellow rounded-full border-[3px] border-black z-50" />
          </motion.div>
        </div>
      </section>

      {/* ── Stats Strip ───────────────────────────── */}
      <section className="bg-black text-white py-8 border-y-2 border-black">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="grid grid-cols-3 gap-4 divide-x divide-white/20">
            {stats.map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center px-4"
              >
                <p className="text-3xl md:text-4xl font-extrabold text-brand-yellow">{stat.value}</p>
                <p className="text-xs md:text-sm text-white/60 mt-1 font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Upcoming Events ───────────────────────── */}
      <section className="py-20 px-6">
        <div className="max-w-[1200px] mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            className="flex items-end justify-between mb-10"
          >
            <div>
              <p className="text-sm font-bold text-black/50 uppercase tracking-widest mb-2">Demnächst</p>
              <h2 className="text-4xl md:text-5xl font-extrabold leading-tight">
                Kommende<br />Aktionen
              </h2>
            </div>
            <Button asChild variant="ghost" className="hidden md:flex items-center gap-1.5 font-bold">
              <Link to={ROUTES.aktionen}>
                Alle anzeigen
                <ChevronRight className="w-4 h-4" />
              </Link>
            </Button>
          </motion.div>

          {upcomingEvents.length === 0 && (
            <div className="rounded-[1.5rem] border-2 border-dashed border-black/30 bg-white p-8 text-center">
              <p className="font-bold text-lg">Gerade sind keine Aktionen angekündigt.</p>
              <p className="text-sm text-black/60 mt-1">Neue Termine veröffentlichen wir hier und auf Instagram.</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {upcomingEvents.map((event, i) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: i * 0.1 }}
              >
                <EventCard event={event} />
              </motion.div>
            ))}
          </div>

          <div className="mt-8 flex md:hidden justify-center">
            <Button asChild variant="primary">
              <Link to={ROUTES.aktionen}>Alle Aktionen anzeigen <ArrowRight className="ml-2 w-4 h-4" /></Link>
            </Button>
          </div>
        </div>
      </section>



      {/* ── Gallery Teaser ───────────────────────── */}
      <section className="py-20 px-6 bg-brand-lilac/10 border-y-2 border-black">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex items-end justify-between mb-8 gap-4 flex-wrap">
            <div>
              <p className="text-sm font-bold text-black/50 uppercase tracking-widest mb-2">Aus der Galerie</p>
              <h2 className="text-4xl md:text-5xl font-extrabold leading-tight">Momente aus dem Jufo</h2>
            </div>
            <Button asChild variant="primary">
              <Link to={ROUTES.galerie}>Zur Galerie <ArrowRight className="ml-2 w-4 h-4" /></Link>
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {galleryTeaserImages.map((image) => (
              <div key={image.id} className="rounded-2xl overflow-hidden border-2 border-black shadow-[3px_3px_0_#000] bg-white">
                <picture>
                  {image.image.webp && <source srcSet={image.image.webp} type="image/webp" />}
                  <img
                    src={image.image.src}
                    alt={image.image.alt}
                    loading="lazy"
                    className="w-full h-40 md:h-48 object-cover"
                  />
                </picture>
              </div>
            ))}
          </div>

          <p className="mt-5 text-xs text-black/60 font-medium">
            Bildrechte und Fotograf:innen sind in der Galerie bei den jeweiligen Bildern hinterlegt.
          </p>
        </div>
      </section>

      {/* ── News Teaser ─────────────────────────── */}
      <section className="py-20 px-6 bg-brand-lilac/20">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex items-end justify-between mb-10 gap-4 flex-wrap">
            <div>
              <p className="text-sm font-bold text-black/50 uppercase tracking-widest mb-2">Neuigkeiten</p>
              <h2 className="text-4xl md:text-5xl font-extrabold leading-tight">Neueste Beiträge</h2>
            </div>
            <Button asChild variant="ghost" className="flex items-center gap-1.5 font-bold">
              <Link to={ROUTES.news}>Alle News <ChevronRight className="w-4 h-4" /></Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {latestPosts.map((post) => (
              <article key={post.id} className="border-2 border-black rounded-2xl overflow-hidden bg-white shadow-[4px_4px_0_#000]">
                {post.cover_image && <img src={post.cover_image} alt={post.title} className="w-full h-44 object-cover" />}
                <div className="p-5">
                  <p className="text-xs uppercase tracking-wider text-black/50 mb-2">
                    {formatPublishedDate(post)}
                  </p>
                  <h3 className="text-xl font-extrabold mb-2">{post.title}</h3>
                  <p className="text-sm text-black/70 mb-4">{post.excerpt}</p>
                  <Link to={newsDetailPath(post.slug)} className="font-bold underline">Beitrag lesen</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── About Teaser ──────────────────────────── */}
      <section className="section-with-watermark py-20 px-6 bg-brand-black text-white overflow-hidden">
        <BrandWatermark tone="light" className="top-10 right-[-5rem]" />
        <div className="absolute -right-32 -top-32 w-96 h-96 rounded-full bg-brand-yellow/10" />
        <div className="absolute -left-20 bottom-0 w-64 h-64 rounded-full bg-brand-lilac/10" />

        <div className="max-w-[1200px] mx-auto grid md:grid-cols-2 gap-12 items-center relative z-10">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.6 }}
            className="space-y-5"
          >
            <p className="text-sm font-bold text-brand-yellow uppercase tracking-widest">Über uns</p>
            <h2 className="text-4xl md:text-5xl font-extrabold leading-tight">
              Was ist das<br />Jugendforum<br />Grafing?
            </h2>
            <p className="text-white/70 leading-relaxed max-w-md">
              Das Jugendforum Grafing ist ein gewähltes Gremium junger Menschen aus Grafing und Umgebung.
              Wir vertreten die Interessen von Jugendlichen gegenüber der Stadtpolitik und setzen uns für
              ein lebenswertes Grafing ein – mit konkreten Projekten, Events und politischem Engagement.
            </p>
            <div className="flex gap-8 pt-2">
              <div>
                <p className="text-2xl font-extrabold text-brand-yellow">{organization.meetingCadence}</p>
                <p className="text-xs text-white/50 mt-0.5">Treffen & Austausch</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-brand-yellow">Offen</p>
                <p className="text-xs text-white/50 mt-0.5">für alle {membershipAgeRangeLabel}</p>
              </div>
            </div>
            <Button asChild variant="accent" className="mt-2">
              <Link to={ROUTES.ueberUns}>
                Mehr erfahren <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="relative h-80 hidden md:block"
          >
            <div className="w-full h-full rounded-[2rem] overflow-hidden border-4 border-white/20">
              <img
                src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80"
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-4 -right-4 bg-brand-yellow text-black rounded-[1rem] border-2 border-black shadow-[4px_4px_0_rgba(255,255,255,0.3)] px-5 py-3">
              <p className="text-xs font-bold uppercase tracking-wider">Regelmäßiges Treffen</p>
              <p className="text-base font-extrabold mt-0.5 flex items-center gap-1.5">
                <Calendar className="w-4 h-4" /> {organization.meetingCadence}
              </p>
              <p className="text-xs text-black/60 flex items-center gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5" /> {organization.venue.name}
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────── */}
      <section className="py-20 px-6">
        <div className="max-w-[1200px] mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            className="text-center mb-14"
          >
            <p className="text-sm font-bold text-black/50 uppercase tracking-widest mb-2">So funktioniert's</p>
            <h2 className="text-4xl md:text-5xl font-extrabold">In 3 Schritten dabei</h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Bewerben',
                description: `Füll unser kurzes Bewerbungsformular aus. Alter ${membership.minAge}–${membership.maxAge}, wohnhaft in Grafing oder Umgebung.`,
                color: 'bg-brand-yellow',
              },
              {
                step: '02',
                title: 'Kennenlernen',
                description: 'Komm zu einem unserer offenen Treffen. Wir lernen uns kennen und du erfährst, wie das Jufo funktioniert.',
                color: 'bg-brand-lilac',
              },
              {
                step: '03',
                title: 'Mitmachen',
                description: 'Du bist Teil des Teams! Plane Events, bringe Ideen ein und gestalte Grafing mit.',
                color: 'bg-white',
              },
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ delay: i * 0.12 }}
                className={`${item.color} rounded-[1.5rem] border-2 border-black shadow-[4px_4px_0_#000] p-7 space-y-4 hover:-translate-y-1 hover:shadow-[6px_6px_0_#000] transition-all`}
              >
                <span className="text-5xl font-extrabold text-black/20">{item.step}</span>
                <h3 className="text-xl font-extrabold">{item.title}</h3>
                <p className="text-sm text-black/60 leading-relaxed">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ───────────────────────────── */}
      <section className="px-6 pb-20">
        <div className="max-w-[1200px] mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            className="bg-brand-yellow rounded-[2rem] border-2 border-black shadow-[6px_6px_0_#000] p-10 md:p-14 flex flex-col md:flex-row items-center justify-between gap-8"
          >
            <div className="space-y-3 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-3">
                <Logo size={40} />
                <h2 className="text-3xl md:text-4xl font-extrabold">Verschaff deiner Stimme Gehör!</h2>
              </div>
              <p className="text-black/70 max-w-md">
                Werde Teil des Jugendforums Grafing und gestalte aktiv mit.
                Deine Ideen, deine Stadt.
              </p>
              <div className="flex items-center gap-2 text-sm font-bold">
                <Users className="w-4 h-4" />
                Offen für alle {membershipAgeRangeLabel} aus Grafing und Umgebung
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button asChild variant="secondary" size="lg">
                <Link to={ROUTES.mitmachen}>
                  Jetzt bewerben <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
              </Button>
              <Button asChild variant="primary" size="lg">
                <Link to={ROUTES.aktionen}>Aktionen entdecken</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
