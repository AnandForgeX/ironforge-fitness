/* ============================================================================
   IRONFORGE FITNESS — Visual & Kinetic Effects Engine
   Scroll Progress, Forge Ember Particles, 3D Hero HUD Tilt, Spotlight & Reveal
   ============================================================================ */

window.IronForgeEffects = (() => {
  function initScrollProgress() {
    let bar = document.getElementById('scroll-progress');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'scroll-progress';
      bar.className = 'scroll-progress';
      document.body.appendChild(bar);
    }
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
      bar.style.width = pct + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  function initHeroParticles() {
    const canvas = document.getElementById('hero-particles');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let rafId = null;

    function resize() {
      const parent = canvas.parentElement;
      width = canvas.width = parent ? parent.offsetWidth : window.innerWidth;
      height = canvas.height = parent ? parent.offsetHeight : window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    const count = Math.min(48, Math.max(22, Math.floor(window.innerWidth / 34)));
    const particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.2 + 0.8,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(Math.random() * 0.65 + 0.25),
      alpha: Math.random() * 0.55 + 0.25,
      color: i % 5 === 0 ? '184, 245, 0' : '255, 90, 31'
    }));

    function draw() {
      if (document.hidden) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = `rgba(${p.color}, 0.7)`;
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      rafId = requestAnimationFrame(draw);
    }
    draw();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }

  function initHeroParallax() {
    const bg = document.querySelector('.hero-bg');
    if (!bg) return;
    window.addEventListener('scroll', () => {
      if (window.scrollY > window.innerHeight * 1.2) return;
      const offset = window.scrollY * 0.22;
      bg.style.transform = `scale(1.06) translate3d(0, ${offset}px, 0)`;
    }, { passive: true });
  }

  function init3DTiltCard() {
    const card = document.getElementById('hero-hud-card');
    if (!card || window.matchMedia('(pointer: coarse)').matches) return;

    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      const rotY = x * 11;
      const rotX = -y * 9;
      card.style.transform = `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-4px)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
    });
  }

  function initGlassSpotlight() {
    document.addEventListener('mousemove', e => {
      const card = e.target.closest('.glass-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  }

  function initScrollReveal() {
    const targets = document.querySelectorAll('.section-header, .glass-card, .coupon-card, .stat-box, .faq-item');
    targets.forEach((el, idx) => {
      if (!el.classList.contains('reveal-ready')) {
        el.classList.add('reveal-ready');
        el.style.transitionDelay = `${(idx % 4) * 60}ms`;
      }
    });

    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    document.querySelectorAll('.reveal-ready').forEach(el => obs.observe(el));
  }

  function initAll() {
    initScrollProgress();
    initHeroParticles();
    initHeroParallax();
    init3DTiltCard();
    initGlassSpotlight();
    initScrollReveal();
  }

  return {
    initAll,
    initScrollReveal
  };
})();
