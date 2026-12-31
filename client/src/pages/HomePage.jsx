import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Check, Dumbbell, Users, Target, ShieldCheck, ChevronDown } from 'lucide-react';
import { api, formatCurrency } from '../lib/api';
import { Reveal, AnimatedCounter } from '../components/Reveal';
import PublicLayout from '../components/PublicLayout';

const PILLARS = [
  {
    num: '01',
    title: 'Modern Equipment',
    desc: 'Calibrated Eleiko competition plates, custom matte-black power racks, specialty bars, and biomechanical plate-loaded machines built for serious output.',
    icon: Dumbbell
  },
  {
    num: '02',
    title: 'Expert Trainers',
    desc: 'Every coach holds national strength & conditioning credentials with real competitive and physique-preparation track records.',
    icon: Users
  },
  {
    num: '03',
    title: 'Personalised Programs',
    desc: 'Periodized strength, hypertrophy, and metabolic blocks mapped to your biomechanics, schedule, and measurable progress markers.',
    icon: Target
  },
  {
    num: '04',
    title: 'Premium Facilities',
    desc: 'Twenty-four-seven biometric access, infrared sauna, cold plunge contrast recovery, turf conditioning lanes, and architectural locker suites.',
    icon: ShieldCheck
  }
];

const TESTIMONIALS = [
  {
    quote: 'IronForge stripped away every distraction. In ten months under Vikram, my squat jumped 40 kg and my training finally has structure.',
    name: 'Arjun Verma',
    meta: 'Yearly Member • Strength Training',
    metric: '+40 KG SQUAT'
  },
  {
    quote: 'It feels like stepping into a private athletic facility rather than a commercial chain. The coaching, the iron, the discipline—unmatched.',
    name: 'Neha Kapoor',
    meta: 'Quarterly Member • Conditioning',
    metric: '14% BODY FAT DROP'
  },
  {
    quote: 'Every piece of equipment is maintained like precision hardware. Once you train on calibrated steel in this atmosphere, you never go back.',
    name: 'Siddharth Joshi',
    meta: 'Half-Yearly Member • Bodybuilding',
    metric: '18 MONTHS CONSISTENT'
  }
];

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeProgramIdx, setActiveProgramIdx] = useState(0);
  const [activeQuoteIdx, setActiveQuoteIdx] = useState(0);

  useEffect(() => {
    api.get('/api/public/home-data')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const plans = data?.plans || [];
  const trainers = data?.trainers || [];
  const programs = data?.programs || [];
  const stats = data?.stats || {
    activeMembers: 0,
    certifiedTrainers: 0,
    trainingPrograms: 0,
    yearsOfExcellence: 12
  };
  const coupons = data?.coupons || [];
  const activeProgram = programs[activeProgramIdx] || programs[0];
  const activeQuote = TESTIMONIALS[activeQuoteIdx];

  return (
    <PublicLayout>
      {/* ════════════════════════════════════════════════════════════════
          HERO SECTION — FULL-BLEED CINEMATIC EDITORIAL
         ════════════════════════════════════════════════════════════════ */}
      <section id="home" className="relative min-h-[100svh] flex flex-col justify-end overflow-hidden bg-[#090909]">
        {/* Full-screen background image */}
        <div className="absolute inset-0">
          <img
            src="/images/hero-forge.jpg"
            alt="IRONFORGE FITNESS training floor"
            className="w-full h-full object-cover object-center animate-hero-zoom"
          />
          {/* Controlled architectural scrims */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090909] via-[#090909]/45 to-[#090909]/65" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090909]/85 via-[#090909]/35 to-transparent" />
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-36 pb-16 lg:pb-24">
          <div className="max-w-4xl">
            <div className="flex items-center gap-4 mb-6 animate-fade-up">
              <span className="w-10 h-[2px] bg-[#FF5A1F]" />
              <span className="text-[0.7rem] font-semibold uppercase tracking-[0.26em] text-[#F5F5F5]/90">
                {data?.settings?.address || 'Akhnoor, Jammu'} &bull; Performance Sanctuary &bull; Est. {data?.settings?.founded_year || '2014'}
              </span>
            </div>

            <h1 className="font-display font-extrabold uppercase text-[#F5F5F5] text-[clamp(3.6rem,9.2vw,8.6rem)] leading-[0.88] tracking-[-0.02em] animate-fade-up-delay-1">
              Built Through
              <br />
              Discipline<span className="text-[#FF5A1F]">.</span>
            </h1>

            <p className="mt-7 text-lg sm:text-xl text-[#C8C8C8] font-light max-w-xl leading-relaxed animate-fade-up-delay-2">
              Strength isn&apos;t given. It&apos;s forged.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 animate-fade-up-delay-2">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-3 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.18em] px-8 py-4 transition-colors"
              >
                Join The Forge
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                to="/plans"
                className="inline-flex items-center justify-center gap-3 border border-white/30 hover:border-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#090909] text-[#F5F5F5] font-semibold text-xs uppercase tracking-[0.18em] px-8 py-4 transition-colors"
              >
                Explore Memberships
              </Link>
            </div>
          </div>

          {/* Hero Bottom Editorial Strip */}
          <div className="mt-16 pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[0.68rem] uppercase tracking-[0.2em] text-[#858585]">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
              <span>28,000 SQ. FT. FLOOR</span>
              <span>24/7 BIOMETRIC ACCESS</span>
              <span>CALIBRATED STEEL</span>
            </div>
            <a href="#intro" className="inline-flex items-center gap-2 text-[#F5F5F5] hover:text-[#FF5A1F] transition-colors">
              Scroll to explore <ChevronDown className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          A. BRAND INTRODUCTION — ASYMMETRIC EDITORIAL SPLIT
         ════════════════════════════════════════════════════════════════ */}
      <section id="intro" className="scroll-mt-20 bg-[#090909] py-24 lg:py-36 border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <Reveal className="lg:col-span-5">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-5">
                01 / The Standard
              </p>
              <h2 className="font-display font-bold uppercase text-4xl sm:text-5xl lg:text-6xl leading-[0.94] text-[#F5F5F5]">
                No Gimmicks.
                <br />
                No Shortcuts.
                <br />
                <span className="text-[#858585]">Just Iron &amp; Intent.</span>
              </h2>
              <p className="mt-8 text-[#A0A0A0] text-base leading-relaxed max-w-md">
                IRONFORGE FITNESS was conceived as an antidote to noisy, overcrowded commercial chains.
                Every square foot—from competition deadlift platforms to contrast cold-plunge recovery—exists
                to sharpen focus and produce measurable athletic progression.
              </p>
              <div className="mt-9">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] border-b border-[#FF5A1F] pb-1.5 hover:text-[#FF5A1F] transition-colors"
                >
                  Read Our Story <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </Reveal>

            <Reveal className="lg:col-span-7" delay={120}>
              <div className="relative overflow-hidden bg-[#151515] aspect-[16/11]">
                <img
                  src="/images/facility-about.jpg"
                  alt="IronForge Recovery and Training Sanctuary"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090909]/60 via-transparent to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between">
                  <div>
                    <p className="text-[0.65rem] uppercase tracking-[0.22em] text-[#FF5A1F]">Flagship Sanctuary</p>
                    <p className="font-display text-2xl uppercase text-[#F5F5F5] mt-1">Recovery &amp; Contrast Suite</p>
                  </div>
                  <span className="text-xs font-mono text-[#F5F5F5]/70 uppercase">{data?.settings?.address || 'AKHNOOR, JAMMU'}</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          B. ANIMATED STATISTICS — LIVE DATABASE METRICS
         ════════════════════════════════════════════════════════════════ */}
      <section className="bg-[#111111] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-white/10">
            {[
              { label: 'Active Members', value: stats.activeMembers, suffix: '' },
              { label: 'Professional Trainers', value: stats.certifiedTrainers, suffix: '' },
              { label: 'Training Programs', value: stats.trainingPrograms, suffix: '' },
              { label: 'Years of Excellence', value: stats.yearsOfExcellence, suffix: '+' }
            ].map((item, idx) => (
              <div key={item.label} className={`py-12 lg:py-16 ${idx === 0 ? 'pr-6' : 'px-4 sm:px-8'} ${idx % 2 === 0 && idx > 0 ? 'border-t lg:border-t-0 border-white/10' : ''} ${idx === 3 ? 'border-t lg:border-t-0 border-white/10' : ''}`}>
                <div className="font-display font-extrabold text-5xl sm:text-6xl lg:text-7xl text-[#F5F5F5] leading-none">
                  <AnimatedCounter value={item.value} suffix={item.suffix} />
                </div>
                <p className="mt-3 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[#858585]">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          C. MEMBERSHIP PLANS PREVIEW — ARCHITECTURAL TIER GRID
         ════════════════════════════════════════════════════════════════ */}
      <section id="memberships" className="scroll-mt-20 bg-[#090909] py-24 lg:py-32 border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-16">
            <Reveal>
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-4">
                02 / Membership
              </p>
              <h2 className="font-display font-bold uppercase text-4xl sm:text-5xl lg:text-6xl leading-[0.94]">
                Choose Your Commitment
              </h2>
            </Reveal>
            <Reveal delay={100} className="flex flex-col items-start lg:items-end gap-3">
              {coupons[0] && (
                <p className="text-xs text-[#858585]">
                  Active promo: <span className="text-[#FF5A1F] font-semibold tracking-wider">{coupons[0].code}</span> — {coupons[0].description}
                </p>
              )}
              <Link
                to="/plans"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] border-b border-white/30 pb-1.5 hover:border-[#FF5A1F] hover:text-[#FF5A1F] transition-colors"
              >
                Compare All Details &amp; Apply Coupon <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Reveal>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-white/10 divide-y md:divide-y-0 md:divide-x divide-white/10">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="p-8 h-80 animate-pulse bg-[#111111]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-white/10">
              {plans.map((plan, idx) => {
                const featured = Boolean(plan.is_featured);
                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col p-8 lg:p-9 transition-colors duration-300 border-b lg:border-b-0 border-white/10 ${
                      idx < plans.length - 1 ? 'md:border-r' : ''
                    } ${
                      featured
                        ? 'bg-[#151515] border-t-2 border-t-[#FF5A1F]'
                        : 'bg-[#0C0C0C] hover:bg-[#121212]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-6">
                      <span className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#858585]">
                        {plan.duration_label}
                      </span>
                      {featured && (
                        <span className="text-[0.6rem] font-bold uppercase tracking-[0.18em] text-[#FF5A1F]">
                          Most Selected
                        </span>
                      )}
                    </div>

                    <h3 className="font-display font-bold uppercase text-3xl text-[#F5F5F5]">
                      {plan.name}
                    </h3>
                    <div className="mt-4 pb-6 border-b border-white/10 flex items-baseline gap-2">
                      <span className="font-display font-extrabold text-5xl tabular-nums text-[#F5F5F5]">
                        {formatCurrency(plan.monthly_price)}
                      </span>
                      <span className="text-xs text-[#858585] uppercase tracking-wider">
                        / {plan.duration_days} days
                      </span>
                    </div>

                    <p className="mt-5 text-sm text-[#9A9A9A] leading-relaxed min-h-[44px]">
                      {plan.tagline}
                    </p>

                    <ul className="mt-6 space-y-3 flex-1">
                      {(plan.facilities || []).slice(0, 4).map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-sm text-[#D0D0D0]">
                          <Check className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <Link
                      to={`/register?plan=${plan.id}`}
                      className={`mt-8 w-full py-3.5 text-center text-xs font-bold uppercase tracking-[0.16em] transition-colors ${
                        featured
                          ? 'bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909]'
                          : 'border border-white/25 text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#090909]'
                      }`}
                    >
                      Select {plan.name}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          D. TRAINING PROGRAMS — INTERACTIVE EDITORIAL INDEX
         ════════════════════════════════════════════════════════════════ */}
      <section id="programs" className="scroll-mt-20 bg-[#111111] py-24 lg:py-32 border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14">
            <Reveal>
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-4">
                03 / Disciplines
              </p>
              <h2 className="font-display font-bold uppercase text-4xl sm:text-5xl lg:text-6xl leading-[0.94]">
                Training Programs
              </h2>
            </Reveal>
            <Link
              to="/programs"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] border-b border-white/30 pb-1.5 hover:border-[#FF5A1F] hover:text-[#FF5A1F] transition-colors self-start sm:self-auto"
            >
              View Full Schedule <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Index List */}
            <div className="lg:col-span-5 flex flex-col divide-y divide-white/10 border-t border-b border-white/10">
              {programs.map((prog, idx) => {
                const active = idx === activeProgramIdx;
                return (
                  <button
                    key={prog.id}
                    type="button"
                    onMouseEnter={() => setActiveProgramIdx(idx)}
                    onClick={() => setActiveProgramIdx(idx)}
                    className={`w-full text-left py-6 px-3 flex items-center justify-between gap-4 transition-all cursor-pointer group ${
                      active ? 'bg-[#181818]' : 'hover:bg-[#151515]'
                    }`}
                  >
                    <div className="flex items-baseline gap-5">
                      <span className={`text-xs font-mono ${active ? 'text-[#FF5A1F]' : 'text-[#666]'}`}>
                        0{idx + 1}
                      </span>
                      <div>
                        <h3 className={`font-display font-bold uppercase text-2xl sm:text-3xl transition-colors ${active ? 'text-[#F5F5F5]' : 'text-[#9A9A9A] group-hover:text-[#F5F5F5]'}`}>
                          {prog.title}
                        </h3>
                        <p className="text-[0.68rem] uppercase tracking-[0.16em] text-[#777] mt-1">
                          {prog.duration_minutes} MIN &bull; {prog.difficulty}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className={`w-4 h-4 shrink-0 transition-transform ${active ? 'text-[#FF5A1F] translate-x-1' : 'text-[#555]'}`} />
                  </button>
                );
              })}
            </div>

            {/* Right Active Visual */}
            <div className="lg:col-span-7 relative min-h-[380px] sm:min-h-[460px] bg-[#090909] overflow-hidden">
              {activeProgram && (
                <>
                  <img
                    key={activeProgram.id}
                    src={activeProgram.image_url || '/images/program-strength.jpg'}
                    alt={activeProgram.title}
                    className="w-full h-full object-cover absolute inset-0 transition-opacity duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090909] via-[#090909]/35 to-transparent" />
                  <div className="relative z-10 h-full flex flex-col justify-end p-8 sm:p-10">
                    <span className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#FF5A1F]">
                      {activeProgram.schedule_days} &bull; {activeProgram.schedule_time}
                    </span>
                    <h3 className="font-display font-extrabold uppercase text-4xl sm:text-5xl text-[#F5F5F5] mt-2">
                      {activeProgram.title}
                    </h3>
                    <p className="mt-3 text-[#D0D0D0] text-sm sm:text-base max-w-xl leading-relaxed">
                      {activeProgram.description}
                    </p>
                    <div className="mt-6 flex items-center justify-between pt-5 border-t border-white/15">
                      <span className="text-xs uppercase tracking-[0.16em] text-[#A0A0A0]">
                        Lead Coach: <strong className="text-[#F5F5F5]">{activeProgram.trainer_name || 'IronForge Staff'}</strong>
                      </span>
                      <Link
                        to="/programs"
                        className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF5A1F] hover:text-[#F5F5F5] transition-colors inline-flex items-center gap-1.5"
                      >
                        Program Details <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          E. MEET OUR TRAINERS — EDITORIAL PORTRAIT STRIP
         ════════════════════════════════════════════════════════════════ */}
      <section id="trainers" className="scroll-mt-20 bg-[#090909] py-24 lg:py-32 border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14">
            <Reveal>
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-4">
                04 / Coaching Roster
              </p>
              <h2 className="font-display font-bold uppercase text-4xl sm:text-5xl lg:text-6xl leading-[0.94]">
                Meet Our Trainers
              </h2>
            </Reveal>
            <Link
              to="/trainers"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] border-b border-white/30 pb-1.5 hover:border-[#FF5A1F] hover:text-[#FF5A1F] transition-colors self-start sm:self-auto"
            >
              Full Coaching Roster <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trainers.slice(0, 4).map((t, idx) => (
              <Reveal key={t.id} delay={idx * 70}>
                <Link to="/trainers" className="group block">
                  <div className="relative aspect-[3/4] overflow-hidden bg-[#151515]">
                    <img
                      src={t.photo_url || '/images/trainer-marcus.jpg'}
                      alt={t.full_name}
                      className="w-full h-full object-cover object-top grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090909]/85 via-transparent to-transparent" />
                    <div className="absolute bottom-5 left-5 right-5">
                      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#FF5A1F]">
                        {t.experience_years} Years Experience
                      </p>
                      <h3 className="font-display font-bold uppercase text-2xl sm:text-3xl text-[#F5F5F5] mt-1">
                        {t.full_name}
                      </h3>
                      <p className="text-xs text-[#C0C0C0] mt-1">{t.specialization}</p>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          F. WHY CHOOSE IRONFORGE — EDITORIAL SPLIT + HAIRLINE LIST
         ════════════════════════════════════════════════════════════════ */}
      <section className="bg-[#111111] py-24 lg:py-32 border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <Reveal className="lg:col-span-6 order-2 lg:order-1">
              <div className="aspect-[4/3] overflow-hidden bg-[#090909]">
                <img
                  src="/images/program-strength.jpg"
                  alt="Strength training at IronForge"
                  className="w-full h-full object-cover"
                />
              </div>
            </Reveal>

            <div className="lg:col-span-6 order-1 lg:order-2">
              <Reveal>
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F] mb-4">
                  05 / Why IronForge
                </p>
                <h2 className="font-display font-bold uppercase text-4xl sm:text-5xl lg:text-6xl leading-[0.94] mb-10">
                  Built For Serious Progress.
                </h2>
              </Reveal>

              <div className="divide-y divide-white/10 border-t border-b border-white/10">
                {PILLARS.map((p) => {
                  const Icon = p.icon;
                  return (
                    <div key={p.num} className="py-6 flex items-start gap-5 group">
                      <span className="text-xs font-mono text-[#FF5A1F] mt-1">{p.num}</span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="font-display font-bold uppercase text-2xl text-[#F5F5F5] group-hover:text-[#FF5A1F] transition-colors">
                            {p.title}
                          </h3>
                          <Icon className="w-4 h-4 text-[#666] group-hover:text-[#FF5A1F] transition-colors" />
                        </div>
                        <p className="text-sm text-[#9A9A9A] mt-1.5 leading-relaxed">{p.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          G. TESTIMONIALS — EDITORIAL STATEMENT QUOTE
         ════════════════════════════════════════════════════════════════ */}
      <section className="bg-[#090909] py-24 lg:py-32 border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-3">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-[#FF5A1F]">
                06 / Member Voices
              </p>
              <div className="mt-8 flex lg:flex-col gap-3">
                {TESTIMONIALS.map((item, idx) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setActiveQuoteIdx(idx)}
                    className={`text-left text-xs uppercase tracking-[0.16em] py-2 px-3 border-l-2 transition-colors cursor-pointer ${
                      idx === activeQuoteIdx
                        ? 'border-[#FF5A1F] text-[#F5F5F5]'
                        : 'border-white/10 text-[#666] hover:text-[#B0B0B0]'
                    }`}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-9">
              <blockquote className="font-display font-semibold uppercase text-3xl sm:text-5xl lg:text-[3.4rem] leading-[1.06] text-[#F5F5F5] tracking-[-0.01em]">
                &ldquo;{activeQuote.quote}&rdquo;
              </blockquote>
              <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#F5F5F5]">{activeQuote.name}</p>
                  <p className="text-xs text-[#858585] mt-0.5">{activeQuote.meta}</p>
                </div>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
                  {activeQuote.metric}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          H. STRONG FINAL CTA
         ════════════════════════════════════════════════════════════════ */}
      <section id="contact-cta" className="scroll-mt-20 relative bg-[#151515] py-28 lg:py-36 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/hero-gym.jpg"
            alt=""
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090909] via-[#090909]/85 to-[#090909]/70" />
        </div>
        <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.26em] text-[#FF5A1F] mb-5">
              Start Today
            </p>
            <h2 className="font-display font-extrabold uppercase text-5xl sm:text-6xl lg:text-8xl leading-[0.88] text-[#F5F5F5]">
              Step Onto
              <br />
              The Floor<span className="text-[#FF5A1F]">.</span>
            </h2>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-3 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.18em] px-9 py-4 transition-colors"
            >
              Join The Forge <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-3 border border-white/30 hover:border-[#F5F5F5] text-[#F5F5F5] font-semibold text-xs uppercase tracking-[0.18em] px-9 py-4 transition-colors"
            >
              Book A Private Tour
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
