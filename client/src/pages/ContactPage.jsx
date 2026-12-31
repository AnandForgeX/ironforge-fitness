import React, { useEffect, useState } from 'react';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { api, formatPhone } from '../lib/api';
import { useToast } from '../context/ToastContext';

export default function ContactPage() {
  const toast = useToast();
  const [settings, setSettings] = useState({});
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/public/settings')
      .then((res) => setSettings(res.settings || {}))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.full_name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.subject.trim().length < 2 || form.message.trim().length < 8) {
      setError('Please provide a subject and a message of at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/api/public/enquiries', form);
      setSubmitted(true);
      setForm({ full_name: '', email: '', phone: '', subject: '', message: '' });
      toast.success(res.message);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="pt-36 pb-16 lg:pt-44 lg:pb-24 bg-[#090909] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.26em] text-[#FF5A1F] mb-5">
            Direct Concierge
          </p>
          <h1 className="font-display font-extrabold uppercase text-5xl sm:text-7xl lg:text-[6rem] leading-[0.88] max-w-4xl">
            Get In Touch<span className="text-[#FF5A1F]">.</span>
          </h1>
          <p className="mt-7 text-[#9A9A9A] text-base sm:text-lg max-w-2xl leading-relaxed">
            Questions about memberships, corporate wellness, personal coaching, or scheduling a private club tour?
            Every enquiry goes directly to our operations team.
          </p>
        </div>
      </section>

      <section className="py-20 lg:py-28 bg-[#090909]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-20">
          {/* Contact Details */}
          <div className="lg:col-span-5 space-y-10">
            <div className="space-y-7 divide-y divide-white/10 border-t border-b border-white/10">
              {[
                {
                  icon: MapPin,
                  label: 'Club Location',
                  value: settings.address || 'Akhnoor, Jammu, J&K 181201'
                },
                {
                  icon: Phone,
                  label: 'Direct Line',
                  value: formatPhone(settings.contact_phone || '9596726838')
                },
                {
                  icon: Mail,
                  label: 'Email',
                  value: settings.contact_email || 'concierge@ironforge.fit'
                },
                {
                  icon: Clock,
                  label: 'Access Hours',
                  value: settings.opening_hours || '24/7 Biometric Access (Staffed 5:00 AM – 10:00 PM Daily)'
                }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="py-6 flex items-start gap-4">
                    <Icon className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-1" />
                    <div>
                      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#858585] mb-1">
                        {item.label}
                      </p>
                      <p className="text-sm text-[#E0E0E0] leading-relaxed">{item.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="aspect-[16/10] bg-[#151515] overflow-hidden border border-white/10">
              <img
                src="/images/facility-about.jpg"
                alt="IronForge Flagship Club"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Form */}
          <div className="lg:col-span-7">
            <div className="bg-[#111111] border border-white/10 p-8 sm:p-12">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#FF5A1F] mb-2">
                Enquiry Form
              </p>
              <h2 className="font-display font-bold uppercase text-3xl sm:text-4xl text-[#F5F5F5] mb-8">
                Send A Message
              </h2>

              {submitted ? (
                <div className="py-14 text-center border border-emerald-500/30 bg-emerald-500/5 px-6">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-4" />
                  <h3 className="font-display font-bold uppercase text-3xl text-[#F5F5F5]">
                    Enquiry Logged
                  </h3>
                  <p className="text-sm text-[#B0B0B0] mt-2 max-w-md mx-auto">
                    Your message has been saved to our system. An IronForge concierge specialist will respond shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-7 px-6 py-3 border border-white/25 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] hover:border-[#FF5A1F] hover:text-[#FF5A1F] transition-colors cursor-pointer"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                  {error && (
                    <div className="p-4 border border-red-500/40 bg-red-500/10 text-xs text-red-300">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="forge-label">Full Name *</label>
                      <input
                        type="text"
                        required
                        className="forge-input"
                        placeholder="Arjun Verma"
                        value={form.full_name}
                        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="forge-label">Email Address *</label>
                      <input
                        type="email"
                        required
                        className="forge-input"
                        placeholder="arjun@email.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="forge-label">Phone Number</label>
                      <input
                        type="tel"
                        className="forge-input"
                        placeholder="+91 98765 43210"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="forge-label">Subject *</label>
                      <input
                        type="text"
                        required
                        className="forge-input"
                        placeholder="Membership / Private Tour / Coaching"
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="forge-label">Message *</label>
                    <textarea
                      rows={5}
                      required
                      className="forge-input resize-none"
                      placeholder="Tell us about your training goals or enquiry..."
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2.5 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.18em] px-9 py-4 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? 'Submitting...' : 'Submit Enquiry'}
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
