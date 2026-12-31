import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Clock, Instagram, ArrowUpRight } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { api } from '../lib/api';
import { Reveal } from '../components/Reveal';

export default function TrainersPage() {
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/public/trainers')
      .then((res) => setTrainers(res.trainers || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <section className="pt-36 pb-16 lg:pt-44 lg:pb-24 bg-[#090909] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.26em] text-[#FF5A1F] mb-5">
            Coaching Staff
          </p>
          <h1 className="font-display font-extrabold uppercase text-5xl sm:text-7xl lg:text-[6rem] leading-[0.88] max-w-4xl">
            Guided By Specialists<span className="text-[#FF5A1F]">.</span>
          </h1>
          <p className="mt-7 text-[#9A9A9A] text-base sm:text-lg max-w-2xl leading-relaxed">
            Our coaches combine sports-science certifications with decades on competition platforms.
            Every member receives guidance grounded in biomechanics and real accountability.
          </p>
        </div>
      </section>

      <section className="py-20 lg:py-28 bg-[#090909] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-[480px] bg-[#111111] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-16">
              {trainers.map((t, idx) => (
                <Reveal key={t.id} delay={idx * 70} className="group">
                  <div className="grid grid-cols-1 sm:grid-cols-12 border border-white/10 bg-[#111111] overflow-hidden h-full">
                    <div className="sm:col-span-5 aspect-[3/4] sm:aspect-auto bg-[#090909] overflow-hidden">
                      <img
                        src={t.photo_url || '/images/trainer-marcus.jpg'}
                        alt={t.full_name}
                        className="w-full h-full object-cover object-top grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-700"
                      />
                    </div>
                    <div className="sm:col-span-7 p-7 sm:p-8 flex flex-col justify-between">
                      <div>
                        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#FF5A1F]">
                          {t.experience_years} Years Experience
                        </p>
                        <h2 className="font-display font-extrabold uppercase text-3xl sm:text-4xl text-[#F5F5F5] mt-1">
                          {t.full_name}
                        </h2>
                        <p className="text-xs uppercase tracking-[0.16em] text-[#A0A0A0] mt-2">
                          {t.specialization}
                        </p>
                        <p className="mt-5 text-sm text-[#B0B0B0] leading-relaxed">
                          {t.bio}
                        </p>

                        <div className="mt-6 space-y-2.5 text-xs text-[#858585]">
                          {t.certifications && (
                            <div className="flex items-start gap-2.5">
                              <Award className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                              <span>{t.certifications}</span>
                            </div>
                          )}
                          <div className="flex items-start gap-2.5">
                            <Clock className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                            <span>{t.availability}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-7 pt-5 border-t border-white/10 flex items-center justify-between gap-4">
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#858585]">
                          <Instagram className="w-3.5 h-3.5" />
                          {t.instagram_handle || '@ironforgefitness'}
                        </span>
                        <Link
                          to="/contact"
                          className="inline-flex items-center gap-1 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[#F5F5F5] hover:text-[#FF5A1F] transition-colors"
                        >
                          Inquire <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
