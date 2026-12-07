import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Instagram, MessageCircle, Send, CheckCircle, MapPin, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { BrandWatermark } from '@/components/ui/BrandWatermark';
import { contact, instagramUrl, mailtoUrl, organization } from '@/data/organization';
import { API_ENDPOINTS, NETWORK_ERROR_MESSAGE, getErrorMessage, postJson } from '@/lib/api';
import { contactFieldLimits, findContactLengthError } from '@/lib/contact-policy';

const contactInfo = [
  {
    icon: <Instagram className="w-5 h-5" />,
    label: 'Instagram',
    value: `@${contact.instagramHandle}`,
    href: instagramUrl,
    color: 'bg-pink-100',
  },
  {
    icon: <Mail className="w-5 h-5" />,
    label: 'E-Mail',
    value: contact.email,
    href: mailtoUrl,
    color: 'bg-blue-100',
  },
  ...(contact.whatsappUrl
    ? [
        {
          icon: <MessageCircle className="w-5 h-5" />,
          label: 'WhatsApp',
          value: 'Schreib uns!',
          href: contact.whatsappUrl,
          color: 'bg-green-100',
        },
      ]
    : []),
];

const initialForm = { name: '', email: '', betreff: '', nachricht: '', honeypot: '' };
type SubmittedContact = { name: string; email: string };

export default function KontaktPage() {
  const [form, setForm] = useState(initialForm);
  const [submitted, setSubmitted] = useState<SubmittedContact | null>(null);
  const confirmationRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the confirmation that replaces the form so screen readers announce it.
  useEffect(() => {
    if (submitted) confirmationRef.current?.focus();
  }, [submitted]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      subject: form.betreff.trim(),
      message: form.nachricht.trim(),
      honeypot: form.honeypot,
    };

    const lengthError = findContactLengthError(payload);
    if (lengthError) {
      setError(lengthError);
      return;
    }
    if (!payload.name || !payload.email || !payload.subject || !payload.message) {
      setError('Bitte fülle alle Pflichtfelder aus.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await postJson(API_ENDPOINTS.contact, payload);
      if (!result.ok || result.data?.ok !== true) {
        setError(getErrorMessage(result.data, 'Nachricht konnte nicht gesendet werden. Bitte versuche es erneut.'));
        return;
      }
      setSubmitted({ name: payload.name, email: payload.email });
    } catch {
      setError(NETWORK_ERROR_MESSAGE);
    } finally {
      setLoading(false);
    }
  };

  const submitLabel = loading ? (
    <span className="flex items-center gap-2">
      <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
      Wird gesendet...
    </span>
  ) : (
    <span className="flex items-center gap-2">
      <Send className="w-5 h-5" />
      Nachricht absenden
    </span>
  );

  return (
    <div className="pt-16 min-h-screen">
      {/* Header */}
      <section className="section-with-watermark py-16 px-6 overflow-hidden">
        <BrandWatermark className="top-6 right-[-3.5rem]" />
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-brand-lilac rounded-full -z-10 opacity-60" />
        <div className="max-w-[1200px] mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p className="text-sm font-bold text-black/50 uppercase tracking-widest mb-3">Wir freuen uns von dir zu hören</p>
            <h1 className="text-5xl md:text-6xl font-extrabold leading-tight">
              Kontakt
            </h1>
            <p className="mt-4 text-base text-black/60 max-w-lg leading-relaxed">
              Fragen, Ideen oder Feedback? Schreib uns einfach – wir melden uns schnellstmöglich zurück.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Contact Cards + Form */}
      <section className="py-8 px-6 pb-20">
        <div className="max-w-[1200px] mx-auto grid md:grid-cols-[1fr_2fr] gap-10">
          {/* Left: Info */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-4"
          >
            <h2 className="text-xl font-extrabold">Direkt erreichen</h2>
            {contactInfo.map((item, i) => (
              <a
                key={i}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 bg-white rounded-xl border-2 border-black shadow-[3px_3px_0_#000] p-4 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#000] transition-all"
              >
                <div className={`w-10 h-10 ${item.color} rounded-lg border-2 border-black flex items-center justify-center flex-shrink-0`}>
                  {item.icon}
                </div>
                <div>
                  <p className="text-xs font-bold text-black/50 uppercase tracking-wider">{item.label}</p>
                  <p className="text-sm font-semibold">{item.value}</p>
                </div>
              </a>
            ))}

            <div className="bg-brand-yellow rounded-[1.5rem] border-2 border-black shadow-[4px_4px_0_#000] p-5 space-y-3 mt-4">
              <h3 className="font-extrabold">Unser Treffpunkt</h3>
              <p className="text-sm text-black/70 flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>
                  {organization.venue.name}<br />
                  {organization.venue.street}<br />
                  {organization.venue.city}
                </span>
              </p>
              <p className="text-sm text-black/70 flex items-start gap-2">
                <Clock className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>
                  Treffen nach Ankündigung<br />
                  (auf Instagram und hier)
                </span>
              </p>
            </div>
          </motion.div>

          {/* Right: Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            {!submitted ? (
              <div className="bg-white rounded-[2rem] border-2 border-black shadow-[6px_6px_0_#000] p-8">
                <h2 className="text-2xl font-extrabold mb-6">Nachricht senden</h2>
                <form onSubmit={handleSubmit} className="space-y-5">
                  <input
                    type="text"
                    name="honeypot"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.honeypot}
                    onChange={handleChange}
                    className="hidden"
                    aria-hidden="true"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="name" className="block text-xs font-bold mb-1.5 uppercase tracking-wider">
                        Dein Name *
                      </label>
                      <input
                        id="name"
                        type="text"
                        name="name"
                        maxLength={contactFieldLimits.name}
                        required
                        value={form.name}
                        onChange={handleChange}
                        className="w-full border-2 border-black rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-yellow"
                        placeholder="Max Mustermann"
                      />
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-xs font-bold mb-1.5 uppercase tracking-wider">
                        E-Mail *
                      </label>
                      <input
                        id="email"
                        type="email"
                        name="email"
                        maxLength={contactFieldLimits.email}
                        required
                        value={form.email}
                        onChange={handleChange}
                        className="w-full border-2 border-black rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-yellow"
                        placeholder="max@beispiel.de"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="betreff" className="block text-xs font-bold mb-1.5 uppercase tracking-wider">
                      Betreff *
                    </label>
                    <input
                      id="betreff"
                      type="text"
                      name="betreff"
                        maxLength={contactFieldLimits.subject}
                      required
                      value={form.betreff}
                      onChange={handleChange}
                      className="w-full border-2 border-black rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-yellow"
                      placeholder="Worum geht es?"
                    />
                  </div>

                  <div>
                    <label htmlFor="nachricht" className="block text-xs font-bold mb-1.5 uppercase tracking-wider">
                      Nachricht *
                    </label>
                    <textarea
                      id="nachricht"
                      name="nachricht"
                        maxLength={contactFieldLimits.message}
                      required
                      rows={5}
                      value={form.nachricht}
                      onChange={handleChange}
                      className="w-full border-2 border-black rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-yellow resize-none"
                      placeholder="Deine Nachricht an das Jugendforum Grafing..."
                    />
                  </div>

                  {error && (
                    <div role="alert" className="rounded-xl border-2 border-red-400 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {error}
                    </div>
                  )}

                  <p className="text-xs text-black/60 leading-relaxed">
                    Deine Angaben verwenden wir nur, um deine Anfrage zu beantworten. Mehr dazu in der{' '}
                    <Link to="/datenschutz" className="underline underline-offset-2">Datenschutzerklärung</Link>.
                  </p>

                  <Button
                    type="submit"
                    variant="accent"
                    size="lg"
                    className="w-full"
                    disabled={loading}
                  >
                    {submitLabel}
                  </Button>
                </form>
              </div>
            ) : (
              <div className="bg-white rounded-[2rem] border-2 border-black shadow-[6px_6px_0_#000] p-10 flex flex-col items-center text-center gap-5">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center border-2 border-green-400">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <div className="space-y-2">
                  <h3 ref={confirmationRef} tabIndex={-1} className="text-xl font-extrabold focus:outline-none">Nachricht erhalten!</h3>
                  <p className="text-sm text-black/60 leading-relaxed max-w-sm">
                    Danke für deine Nachricht, <strong>{submitted.name}</strong>! Wir melden uns bald per E-Mail
                    an <strong>{submitted.email}</strong> bei dir.
                  </p>
                </div>
                <Button
                  variant="primary"
                  onClick={() => {
                    setSubmitted(null);
                    setError(null);
                    setForm(initialForm);
                  }}
                >
                  Neue Nachricht
                </Button>
              </div>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  );
}
