import { Link } from 'react-router-dom';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, MapPin, Clock, Users, Send, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { BrandWatermark } from '@/components/ui/BrandWatermark';
import { EventCard } from './EventCard';
import { canRegister, formatDate, type JufoEvent } from '@/data/events';
import { API_ENDPOINTS, NETWORK_ERROR_MESSAGE, getErrorMessage, postJson } from '@/lib/api';
import { useModalDialog } from '@/lib/useModalDialog';
import { useEvents } from './useEvents';

type Filter = 'alle' | 'workshop' | 'event' | 'social' | 'sport';

const filterLabels: Record<Filter, string> = {
  alle: 'Alle',
  workshop: 'Workshops',
  event: 'Events',
  social: 'Social',
  sport: 'Sport',
};

type SubmittedRegistration = { name: string; email: string };

function RegisterModal({
  event,
  onClose,
  onRegistered,
}: {
  event: JufoEvent;
  onClose: () => void;
  onRegistered: () => void;
}) {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState<SubmittedRegistration | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Keep the dialog open while a request is pending so its result is not lost.
  const requestClose = () => {
    if (!loading) onClose();
  };
  const dialogRef = useModalDialog<HTMLDivElement>(requestClose, !loading);
  const titleId = `register-title-${event.id}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { name: form.name.trim(), email: form.email.trim(), message: form.message.trim() };

    if (!payload.name) {
      setError('Bitte gib deinen Namen ein.');
      return;
    }
    if (!canRegister(event)) {
      setError('Die Anmeldung für dieses Event ist geschlossen.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await postJson(API_ENDPOINTS.eventRegistrations, { eventId: event.id, ...payload });
      if (!result.ok) {
        setError(getErrorMessage(result.data, 'Anmeldung fehlgeschlagen. Bitte versuche es erneut.'));
        if (result.status === 409) onRegistered();
        return;
      }

      setSubmitted({ name: payload.name, email: payload.email });
      onRegistered();
    } catch {
      setError(NETWORK_ERROR_MESSAGE);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={requestClose}
        aria-hidden="true"
      />
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="relative bg-white rounded-[1.5rem] border-2 border-black shadow-[6px_6px_0_#000] w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto focus:outline-none"
      >
        <button
          type="button"
          onClick={requestClose}
          disabled={loading}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/90 hover:bg-white transition-colors z-10 disabled:opacity-50"
          aria-label="Schließen"
        >
          <X className="w-5 h-5" />
        </button>

        {!submitted ? (
          <>
            <div className="h-36 relative overflow-hidden">
              <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-4 left-5 text-white">
                <h2 id={titleId} className="text-xl font-extrabold">{event.title}</h2>
                <div className="flex items-center gap-3 text-xs mt-1 text-white/80">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(event.date)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {event.time} Uhr
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label htmlFor="name" className="block text-xs font-bold mb-1.5 uppercase tracking-wider">
                  Dein Name *
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full border-2 border-black rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-yellow transition-shadow"
                  placeholder="Max Mustermann"
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-xs font-bold mb-1.5 uppercase tracking-wider">
                  E-Mail-Adresse *
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  maxLength={254}
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full border-2 border-black rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-yellow transition-shadow"
                  placeholder="max@beispiel.de"
                />
              </div>
              <div>
                <label htmlFor="message" className="block text-xs font-bold mb-1.5 uppercase tracking-wider">
                  Anmerkung (optional)
                </label>
                <textarea
                  id="message"
                  maxLength={1000}
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  rows={2}
                  className="w-full border-2 border-black rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-yellow transition-shadow resize-none"
                  placeholder="Fragen oder Besonderheiten?"
                />
              </div>
              {error && <p role="alert" className="text-xs text-red-600 font-medium">{error}</p>}
              {event.spotsLeft !== undefined && (
                <p className="text-xs text-black/50 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Noch {event.spotsLeft} Plätze verfügbar
                </p>
              )}
              <p className="text-xs text-black/50 leading-relaxed">
                Deine Angaben nutzen wir nur zur Organisation dieser Aktion. Mehr dazu in der{' '}
                <Link to="/datenschutz" className="underline underline-offset-2">Datenschutzerklärung</Link>.
              </p>
              <Button
                type="submit"
                variant="accent"
                className="w-full"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    Wird gesendet...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Send className="w-4 h-4" />
                    Anmeldung absenden
                  </span>
                )}
              </Button>
            </form>
          </>
        ) : (
          <div className="p-8 flex flex-col items-center text-center gap-5">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center border-2 border-green-500">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <div className="space-y-2">
              <h3 id={titleId} className="text-xl font-extrabold">Anmeldung erfolgreich!</h3>
              <p className="text-sm text-black/60 leading-relaxed">
                Danke, <strong>{submitted.name}</strong>! Wir haben deine Anmeldung für <strong>{event.title}</strong> erhalten
                und melden uns per E-Mail an <strong>{submitted.email}</strong>.
              </p>
            </div>
            <div className="bg-brand-yellow rounded-xl border-2 border-black p-4 w-full text-left space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider">Details</p>
              <p className="text-sm font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4" /> {formatDate(event.date)}, {event.time} Uhr
              </p>
              <p className="text-sm font-medium flex items-center gap-2">
                <MapPin className="w-4 h-4" /> {event.location}
              </p>
            </div>
            <Button variant="primary" className="w-full" onClick={onClose}>
              Schließen
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default function AktionenPage() {
  const [activeFilter, setActiveFilter] = useState<Filter>('alle');
  const [registerEventId, setRegisterEventId] = useState<string | null>(null);
  const { events, refresh } = useEvents();
  const registerEvent = events.find((e) => e.id === registerEventId) ?? null;

  const filtered = activeFilter === 'alle' ? events : events.filter((e) => e.category === activeFilter);

  return (
    <div className="pt-16 min-h-screen">
      {/* Header */}
      <section className="section-with-watermark py-16 px-6 overflow-hidden">
        <BrandWatermark className="top-6 right-[-3.5rem]" />
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-brand-yellow rounded-full -z-10" />
        <div className="max-w-[1200px] mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p className="text-sm font-bold text-black/50 uppercase tracking-widest mb-3">Jufo Grafing</p>
            <h1 className="text-5xl md:text-6xl font-extrabold leading-tight">
              Unsere<br />Aktionen
            </h1>
            <p className="mt-4 text-base text-black/60 max-w-lg leading-relaxed">
              Von Workshops über Events bis hin zu Sportturnieren – hier findest du alle Aktionen des
              Jugendforums Grafing. Meld dich an und sei dabei!
            </p>
          </motion.div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="px-6 mb-10">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex items-center gap-2 flex-wrap">
            {(Object.keys(filterLabels) as Filter[]).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={activeFilter === f}
                onClick={() => setActiveFilter(f)}
                aria-pressed={activeFilter === f}
                className={`px-4 py-2 rounded-full text-sm font-bold border-2 border-black transition-all ${
                  activeFilter === f
                    ? 'bg-black text-white shadow-[2px_2px_0_#FFC300]'
                    : 'bg-white text-black hover:bg-black/5'
                }`}
              >
                {filterLabels[f]}
              </button>
            ))}
            <span className="ml-auto text-sm text-black/40 font-medium">
              {filtered.length} {filtered.length === 1 ? 'Aktion' : 'Aktionen'}
            </span>
          </div>
        </div>
      </section>

      {/* Event Grid */}
      <section className="px-6 pb-20">
        <div className="max-w-[1200px] mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeFilter}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filtered.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onRegister={(e) => setRegisterEventId(e.id)}
                />
              ))}
            </motion.div>
          </AnimatePresence>

          {filtered.length === 0 && (
            <div className="text-center py-20 text-black/40">
              <p className="text-5xl mb-4">🤷</p>
              <p className="font-bold text-lg">Keine Aktionen in dieser Kategorie</p>
              <p className="text-sm mt-1">Schau bald wieder vorbei!</p>
            </div>
          )}
        </div>
      </section>

      {/* Register Modal */}
      <AnimatePresence>
        {registerEvent && (
          <RegisterModal
            event={registerEvent}
            onClose={() => setRegisterEventId(null)}
            onRegistered={() => void refresh()}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
