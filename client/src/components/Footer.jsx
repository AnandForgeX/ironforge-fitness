import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Youtube, Mail, Phone, MapPin, ArrowUpRight } from 'lucide-react';
import { formatPhone } from '../lib/api';

export default function Footer({ settings = {} }) {
  const email = settings.contact_email || 'concierge@ironforge.fit';
  const rawPhone = settings.contact_phone || '9596726838';
  const phoneDisplay = formatPhone(rawPhone);
  const telHref = rawPhone.replace(/[^\d+]/g, '').length === 10
    ? `+91${rawPhone.replace(/\D/g, '')}`
    : rawPhone;
  const address = settings.address || 'Akhnoor, Jammu, J&K 181201';
  const hours = settings.opening_hours || '24/7 Biometric Access (Staffed 5 AM – 10 PM)';

  return (
    <footer className="bg-[#090909] border-t border-white/10 text-[#F5F5F5]">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-5 pr-0 lg:pr-12">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-2.5 h-8 bg-[#FF5A1F]" />
              <span className="font-display font-extrabold text-3xl tracking-[0.06em]">
                IRONFORGE
              </span>
            </div>
            <p className="text-[#858585] text-sm leading-relaxed max-w-md mb-8">
              Strength isn&apos;t given. It&apos;s forged. A performance training sanctuary engineered
              for disciplined athletes who demand serious iron, world-class coaching, and restorative recovery.
            </p>
            <div className="flex items-center gap-3">
              <a
                href={settings.instagram_url || 'https://instagram.com'}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 border border-white/15 flex items-center justify-center text-[#858585] hover:text-[#F5F5F5] hover:border-[#FF5A1F] transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={settings.youtube_url || 'https://youtube.com'}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 border border-white/15 flex items-center justify-center text-[#858585] hover:text-[#F5F5F5] hover:border-[#FF5A1F] transition-colors"
                aria-label="YouTube"
              >
                <Youtube className="w-4 h-4" />
              </a>
              <a
                href={`mailto:${email}`}
                className="w-10 h-10 border border-white/15 flex items-center justify-center text-[#858585] hover:text-[#F5F5F5] hover:border-[#FF5A1F] transition-colors"
                aria-label="Email"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Explore */}
          <div className="lg:col-span-2">
            <h4 className="font-sans text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[#858585] mb-5">
              Navigation
            </h4>
            <ul className="space-y-3 text-sm">
              {[
                ['/', 'Home'],
                ['/about', 'About Us'],
                ['/plans', 'Memberships'],
                ['/programs', 'Training Programs'],
                ['/trainers', 'Coaches'],
                ['/contact', 'Contact']
              ].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="text-[#C8C8C8] hover:text-[#FF5A1F] transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Members */}
          <div className="lg:col-span-2">
            <h4 className="font-sans text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[#858585] mb-5">
              Portal
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link to="/register" className="text-[#C8C8C8] hover:text-[#FF5A1F] transition-colors inline-flex items-center gap-1">
                  Join Now <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-[#C8C8C8] hover:text-[#FF5A1F] transition-colors">
                  Member Sign In
                </Link>
              </li>
              <li>
                <Link to="/member" className="text-[#C8C8C8] hover:text-[#FF5A1F] transition-colors">
                  Member Dashboard
                </Link>
              </li>
              <li>
                <Link to="/admin" className="text-[#C8C8C8] hover:text-[#FF5A1F] transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h4 className="font-sans text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[#858585] mb-5">
              Club Headquarters
            </h4>
            <div className="space-y-4 text-sm text-[#C8C8C8]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                <span>{address}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                <a href={`tel:${telHref}`} className="hover:text-[#F5F5F5]">{phoneDisplay}</a>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                <a href={`mailto:${email}`} className="hover:text-[#F5F5F5]">{email}</a>
              </div>
              <p className="text-xs text-[#858585] pt-2 border-t border-white/10">
                {hours}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-16 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#858585]">
          <p>&copy; {new Date().getFullYear()} IRONFORGE FITNESS. All rights reserved.</p>
          <p className="uppercase tracking-[0.18em]">Built Through Discipline</p>
        </div>
      </div>
    </footer>
  );
}
