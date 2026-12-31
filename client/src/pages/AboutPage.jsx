import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { Reveal, AnimatedCounter } from '../components/Reveal';
import { api } from '../lib/api';

const TIMELINE = [
  { year: '2014', title: 'The First Foundry', text: 'Opened as a 4,000 sq. ft. competition barbell warehouse built for lifters seeking zero distraction.' },
  { year: '2018', title: 'Performance Expansion', text: 'Expanded to 14,000 sq. ft., introducing conditioning turf lanes, sports science testing, and Olympic platforms.' },
  { year: '2022', title: 'Recovery Architecture', text: 'Added contrast therapy cold plunges, full-spectrum infrared saunas, and biomechanical coaching studios.' },
  { year: '2026', title: 'The Flagship Sanctuary', text: 'Now 28,000 sq. ft. of black steel, calibrated iron, and a dedicated coaching team serving committed athletes.' }
];

export default function AboutPage() {
  const [stats, setStats] = useState({ activeMembers: 0, certifiedTrainers: 0, trainingPrograms: 0, yearsOfExcellence: 12 });

  useEffect(() => {
    api.get('/api/public/home-data')
      .then((res) => {
        if (res.stats) setStats(res.stats);
      })
      .catch(() => {});
  }, []);

  return (
    <PublicLayout>
      {/* Editorial Page Header */}
      <section className="relative pt-36 pb-20 lg:pt-44 lg:pb-28 bg-[#090909] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.26em] text-[#FF5A1F] mb-5">
            About IronForge
          </p>
          <h1 className="font-display font-extrabold uppercase text-5xl sm:text-7xl lg:text-[6.2rem] leading-[0.88] max-w-4xl">
            Forged For Those Who Show Up<span className="text-[#FF5A1F]">.</span>
          </h1>
          <p className="mt-8 text-lg text-[#9A9A9A] max-w-2xl leading-relaxed">
            We exist for athletes, founders, builders, and everyday competitors who treat physical discipline
            as a foundation for every other pursuit in life.
          </p>
        </div>
      </section>

      {/* Large Architectural Split */}
      <section className="bg-[#111111] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 aspect-[16/11] lg:aspect-auto min-h-[380px] bg-[#090909]">
            <img
              src="/images/facility-about.jpg"
              alt="IronForge interior architecture"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-5">
              Our Ethos
            </p>
            <h2 className="font-display font-bold uppercase text-4xl sm:text-5xl leading-[0.95] text-[#F5F5F5]">
              Design That Respects The Work.
            </h2>
            <p className="mt-6 text-[#A0A0A0] text-sm sm:text-base leading-relaxed">
              Every detail—lighting temperature, acoustics, bar knurling, floor density, and coach-to-member ratios—is
              calibrated deliberately. We reject neon clichés and overcrowded layouts in favor of raw materials,
              architectural calm, and uncompromising performance hardware.
            </p>
            <div className="mt-10 grid grid-cols-2 gap-6 pt-8 border-t border-white/10">
              <div>
                <p className="font-display font-extrabold text-4xl text-[#F5F5F5]">
                  <AnimatedCounter value={stats.activeMembers} />
                </p>
                <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585] mt-1">Active Members</p>
              </div>
              <div>
                <p className="font-display font-extrabold text-4xl text-[#F5F5F5]">
                  <AnimatedCounter value={stats.yearsOfExcellence} suffix="+" />
                </p>
                <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585] mt-1">Years Operating</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Brand Evolution Timeline */}
      <section className="py-24 lg:py-32 bg-[#090909] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <Reveal className="mb-16">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-4">
              Evolution
            </p>
            <h2 className="font-display font-bold uppercase text-4xl sm:text-5xl lg:text-6xl">
              Over A Decade Under Iron
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-white/10">
            {TIMELINE.map((step, i) => (
              <Reveal key={step.year} delay={i * 80} className="pt-8 pb-8 pr-6 lg:border-r lg:last:border-r-0 lg:px-6 lg:first:pl-0 border-white/10 border-b md:border-b-0">
                <span className="font-display font-extrabold text-5xl text-[#FF5A1F]">{step.year}</span>
                <h3 className="font-display font-bold uppercase text-2xl text-[#F5F5F5] mt-4">
                  {step.title}
                </h3>
                <p className="text-sm text-[#9A9A9A] mt-3 leading-relaxed">{step.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-[#111111]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col sm:flex-row sm:items-center justify-between gap-8">
          <div>
            <h2 className="font-display font-bold uppercase text-4xl sm:text-5xl text-[#F5F5F5]">
              Experience the floor in person.
            </h2>
            <p className="text-[#858585] text-sm mt-2">Schedule a private walkthrough with our coaching directors.</p>
          </div>
          <div className="flex gap-4">
            <Link to="/contact" className="border border-white/25 hover:border-[#F5F5F5] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors">
              Book Tour
            </Link>
            <Link to="/register" className="bg-[#FF5A1F] hover:bg-[#D94612] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#090909] inline-flex items-center gap-2 transition-colors">
              Join Now <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
