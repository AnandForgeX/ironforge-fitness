import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Calendar, Users, ArrowUpRight } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { api } from '../lib/api';
import { Reveal } from '../components/Reveal';

export default function ProgramsPage() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    api.get('/api/public/programs')
      .then((res) => setPrograms(res.programs || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = ['All', ...new Set(programs.map((p) => p.category))];
  const visible = filter === 'All' ? programs : programs.filter((p) => p.category === filter);

  return (
    <PublicLayout>
      <section className="pt-36 pb-16 lg:pt-44 lg:pb-24 bg-[#090909] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.26em] text-[#FF5A1F] mb-5">
            Training Disciplines
          </p>
          <h1 className="font-display font-extrabold uppercase text-5xl sm:text-7xl lg:text-[6rem] leading-[0.88] max-w-4xl">
            Structured For Results<span className="text-[#FF5A1F]">.</span>
          </h1>
          <p className="mt-7 text-[#9A9A9A] text-base sm:text-lg max-w-2xl leading-relaxed">
            Every program follows deliberate periodization—never random exhaustion.
            Filter by discipline to inspect schedules, coaching leads, and session structure.
          </p>

          {/* Minimal Filter Bar */}
          {categories.length > 1 && (
            <div className="mt-12 flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.16em] border transition-colors cursor-pointer ${
                    filter === cat
                      ? 'bg-[#FF5A1F] border-[#FF5A1F] text-[#090909]'
                      : 'border-white/15 text-[#A0A0A0] hover:border-white/40 hover:text-[#F5F5F5]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-[#090909] divide-y divide-white/10">
        {loading ? (
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-20 space-y-10">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 bg-[#111111] animate-pulse" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-24 text-center text-[#858585]">
            No training programs match this filter.
          </div>
        ) : (
          visible.map((prog, idx) => (
            <Reveal key={prog.id} className={idx % 2 === 1 ? 'bg-[#0F0F0F]' : 'bg-[#090909]'}>
              <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12">
                <div className={`lg:col-span-6 aspect-[16/10] lg:aspect-auto min-h-[340px] bg-[#151515] overflow-hidden ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                  <img
                    src={prog.image_url || '/images/program-strength.jpg'}
                    alt={prog.title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                  />
                </div>
                <div className={`lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-center ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                  <div className="flex items-center gap-4 mb-4">
                    <span className="font-mono text-xs text-[#FF5A1F]">0{idx + 1}</span>
                    <span className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[#858585]">
                      {prog.difficulty}
                    </span>
                  </div>
                  <h2 className="font-display font-extrabold uppercase text-4xl sm:text-5xl text-[#F5F5F5] leading-[0.94]">
                    {prog.title}
                  </h2>
                  <p className="mt-5 text-[#A0A0A0] text-sm sm:text-base leading-relaxed">
                    {prog.description}
                  </p>

                  <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="flex items-center gap-2 text-[#C8C8C8]">
                      <Clock className="w-4 h-4 text-[#FF5A1F]" />
                      <span>{prog.duration_minutes} Minutes</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#C8C8C8]">
                      <Calendar className="w-4 h-4 text-[#FF5A1F]" />
                      <span>{prog.schedule_days}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#C8C8C8]">
                      <Users className="w-4 h-4 text-[#FF5A1F]" />
                      <span>Cap: {prog.max_capacity} Athletes</span>
                    </div>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                    <span className="text-xs uppercase tracking-[0.14em] text-[#858585]">
                      {prog.schedule_time} &bull; Lead: <strong className="text-[#F5F5F5]">{prog.trainer_name || 'Coaching Team'}</strong>
                    </span>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#FF5A1F] hover:text-[#F5F5F5] transition-colors"
                    >
                      Join Program <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          ))
        )}
      </section>
    </PublicLayout>
  );
}
