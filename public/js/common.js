/* ============================================================================
   IRONFORGE FITNESS — Shared Frontend Utilities, Auth Navbar, Modals & Checkout
   ============================================================================ */

window.IronForge = (() => {
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(val) {
    const num = Number(val || 0);
    return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(String(dateStr).slice(0, 10) + 'T00:00:00Z');
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  }

  async function api(url, options = {}) {
    const cfg = {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      credentials: 'same-origin',
      ...options
    };
    const res = await fetch(url, cfg);
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }
    if (!res.ok) {
      throw new Error(data.error || data.message || `Request failed (${res.status})`);
    }
    return data;
  }

  function ensureToastContainer() {
    let el = document.getElementById('toast-container');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast-container';
      el.className = 'toast-container';
      document.body.appendChild(el);
    }
    return el;
  }

  function toast(message, type = 'info') {
    const container = ensureToastContainer();
    const icons = {
      success: 'fa-circle-check',
      error: 'fa-circle-exclamation',
      warning: 'fa-triangle-exclamation',
      info: 'fa-bolt'
    };
    const div = document.createElement('div');
    div.className = `toast toast-${type}`;
    div.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transform = 'translateX(30px)';
      div.style.transition = 'all 0.25s ease';
      setTimeout(() => div.remove(), 260);
    }, 3600);
  }

  function confirmDialog({ title = 'Confirm Action', message = 'Are you sure?', confirmText = 'Confirm', danger = false }) {
    return new Promise(resolve => {
      let backdrop = document.getElementById('if-confirm-modal');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'if-confirm-modal';
        backdrop.className = 'modal-backdrop';
        document.body.appendChild(backdrop);
      }

      backdrop.innerHTML = `
        <div class="modal-box" style="max-width:440px;">
          <div class="modal-header">
            <h3 class="modal-title">${escapeHtml(title)}</h3>
            <button class="modal-close" data-action="cancel"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="modal-body">
            <p style="color:var(--text-secondary);">${escapeHtml(message)}</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline btn-sm" data-action="cancel">Cancel</button>
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="confirm">${escapeHtml(confirmText)}</button>
          </div>
        </div>
      `;
      backdrop.classList.add('active');

      const cleanup = result => {
        backdrop.classList.remove('active');
        resolve(result);
      };

      backdrop.querySelectorAll('[data-action="cancel"]').forEach(btn => {
        btn.onclick = () => cleanup(false);
      });
      backdrop.querySelector('[data-action="confirm"]').onclick = () => cleanup(true);
    });
  }

  function hideLoader() {
    const loader = document.getElementById('page-loader');
    if (loader) {
      setTimeout(() => loader.classList.add('hidden'), 220);
    }
  }

  async function initPublicShell(activeKey = 'home') {
    const navbarEl = document.getElementById('main-navbar');
    const footerEl = document.getElementById('main-footer');
    const annEl = document.getElementById('announcement-bar');

    let auth = { authenticated: false, user: null };
    let settings = {};

    try {
      const [meRes, settingsRes] = await Promise.all([
        api('/api/auth/me'),
        api('/api/public/settings')
      ]);
      auth = meRes;
      settings = settingsRes.settings || {};
    } catch {
      // keep defaults
    }

    if (annEl && settings.announcement_banner) {
      annEl.innerHTML = `<i class="fa-solid fa-fire" style="color:var(--accent-orange);margin-right:8px;"></i>${escapeHtml(settings.announcement_banner)}`;
      annEl.style.display = 'block';
    }

    if (navbarEl) {
      const dashUrl = auth.user && auth.user.role === 'admin' ? '/admin' : '/member';
      const authButtons = auth.authenticated
        ? `
          <a href="${dashUrl}" class="btn btn-outline btn-sm"><i class="fa-solid fa-gauge-high"></i> ${auth.user.role === 'admin' ? 'Admin Panel' : 'My Dashboard'}</a>
          <button id="nav-logout-btn" class="btn btn-primary btn-sm"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
        `
        : `
          <a href="/login" class="btn btn-outline btn-sm">Sign In</a>
          <a href="/register" class="btn btn-primary btn-sm">Join Now</a>
        `;

      navbarEl.innerHTML = `
        <div class="container nav-inner">
          <a href="/" class="brand-logo">
            <span class="brand-mark"><i class="fa-solid fa-dumbbell"></i></span>
            <span class="brand-text">IRON<span>FORGE</span></span>
          </a>
          <ul class="nav-links" id="nav-links">
            <li><a href="/" class="${activeKey === 'home' ? 'active' : ''}">Home</a></li>
            <li><a href="/plans" class="${activeKey === 'plans' ? 'active' : ''}">Membership Plans</a></li>
            <li><a href="/trainers" class="${activeKey === 'trainers' ? 'active' : ''}">Trainers</a></li>
            <li><a href="/contact" class="${activeKey === 'contact' ? 'active' : ''}">Contact</a></li>
          </ul>
          <div class="nav-actions" id="nav-actions">${authButtons}</div>
          <button class="nav-toggle" id="nav-toggle" aria-label="Toggle Menu"><i class="fa-solid fa-bars"></i></button>
        </div>
      `;

      const toggle = document.getElementById('nav-toggle');
      const links = document.getElementById('nav-links');
      const actions = document.getElementById('nav-actions');
      if (toggle) {
        toggle.onclick = () => {
          links.classList.toggle('mobile-open');
          actions.classList.toggle('mobile-open');
        };
      }

      const logoutBtn = document.getElementById('nav-logout-btn');
      if (logoutBtn) {
        logoutBtn.onclick = async () => {
          await api('/api/auth/logout', { method: 'POST' });
          toast('Signed out successfully.', 'success');
          setTimeout(() => { window.location.href = '/'; }, 500);
        };
      }

      window.addEventListener('scroll', () => {
        navbarEl.classList.toggle('scrolled', window.scrollY > 24);
      });
    }

    if (footerEl) {
      footerEl.innerHTML = `
        <div class="container">
          <div class="footer-grid">
            <div>
              <a href="/" class="brand-logo" style="margin-bottom:14px;">
                <span class="brand-mark"><i class="fa-solid fa-dumbbell"></i></span>
                <span class="brand-text">IRON<span>FORGE</span></span>
              </a>
              <p style="color:var(--text-secondary);font-size:0.93rem;max-width:340px;margin-bottom:16px;">
                ${escapeHtml(settings.tagline || 'Forged in Iron. Engineered for Performance.')}
              </p>
              <div style="display:flex;gap:12px;">
                <a href="${escapeHtml(settings.instagram_url || '#')}" target="_blank" class="btn btn-outline btn-sm"><i class="fa-brands fa-instagram"></i></a>
                <a href="${escapeHtml(settings.youtube_url || '#')}" target="_blank" class="btn btn-outline btn-sm"><i class="fa-brands fa-youtube"></i></a>
              </div>
            </div>
            <div>
              <h4>Navigation</h4>
              <ul class="footer-links">
                <li><a href="/">Home</a></li>
                <li><a href="/plans">Membership Plans</a></li>
                <li><a href="/trainers">Elite Trainers</a></li>
                <li><a href="/contact">Contact &amp; Tour</a></li>
              </ul>
            </div>
            <div>
              <h4>Member Portal</h4>
              <ul class="footer-links">
                <li><a href="/login">Member Login</a></li>
                <li><a href="/register">Join IRONFORGE</a></li>
                <li><a href="/member">Member Dashboard</a></li>
                <li><a href="/forgot-password">Reset Password</a></li>
              </ul>
            </div>
            <div>
              <h4>Headquarters</h4>
              <ul class="footer-links" style="color:var(--text-secondary);font-size:0.9rem;">
                <li><i class="fa-solid fa-location-dot" style="color:var(--accent-orange);width:18px;"></i> ${escapeHtml(settings.address || '740 Obsidian Way, San Francisco, CA')}</li>
                <li><i class="fa-solid fa-phone" style="color:var(--accent-orange);width:18px;"></i> ${escapeHtml(settings.contact_phone || '+1 (415) 890-4420')}</li>
                <li><i class="fa-solid fa-envelope" style="color:var(--accent-orange);width:18px;"></i> ${escapeHtml(settings.contact_email || 'concierge@ironforge.fit')}</li>
                <li><i class="fa-solid fa-clock" style="color:var(--accent-lime);width:18px;"></i> ${escapeHtml(settings.opening_hours || '24/7 Biometric Access')}</li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>&copy; ${new Date().getFullYear()} ${escapeHtml(settings.gym_name || 'IRONFORGE FITNESS')}. All rights reserved.</span>
            <span>Commercial Gym Management SaaS Platform</span>
          </div>
        </div>
      `;
    }

    hideLoader();
    return { auth, settings };
  }

  function openPlanCheckoutModal(plan, auth, onSuccess) {
    let backdrop = document.getElementById('if-checkout-modal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'if-checkout-modal';
      backdrop.className = 'modal-backdrop';
      document.body.appendChild(backdrop);
    }

    const isMember = auth && auth.authenticated && auth.user && auth.user.role === 'member';
    const isAdmin = auth && auth.authenticated && auth.user && auth.user.role === 'admin';

    if (isAdmin) {
      toast('You are signed in as Admin. Manage memberships in the Admin Panel.', 'info');
      return;
    }

    let appliedCouponCode = '';
    let discountAmount = 0;
    let finalAmount = Number(plan.monthly_price);

    const render = () => {
      backdrop.innerHTML = `
        <div class="modal-box">
          <div class="modal-header">
            <h3 class="modal-title">${isMember ? 'ACTIVATE / RENEW PLAN' : 'JOIN ' + escapeHtml(plan.name).toUpperCase()}</h3>
            <button class="modal-close" id="checkout-close-btn"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="modal-body">
            <div style="background:rgba(255,90,31,0.08);border:1px solid var(--border-orange);border-radius:12px;padding:16px;margin-bottom:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <strong style="font-size:1.1rem;">${escapeHtml(plan.name)}</strong>
                  <div style="font-size:0.84rem;color:var(--text-secondary);">${escapeHtml(plan.duration_label)} &bull; ${escapeHtml(plan.gym_access)}</div>
                </div>
                <div style="font-family:var(--font-display);font-size:2rem;color:var(--accent-orange);">${formatCurrency(plan.monthly_price)}</div>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Promo / Coupon Code</label>
              <div style="display:flex;gap:10px;">
                <input type="text" id="checkout-coupon-input" class="form-control" placeholder="e.g. IRON20 or FORGE15" value="${escapeHtml(appliedCouponCode)}" style="text-transform:uppercase;font-family:var(--font-mono);" />
                <button type="button" id="checkout-apply-coupon" class="btn btn-outline">Apply</button>
              </div>
              <div id="checkout-coupon-msg" style="font-size:0.84rem;margin-top:4px;"></div>
            </div>

            <div style="background:rgba(255,255,255,0.03);border:1px solid var(--border-subtle);border-radius:12px;padding:14px 16px;margin-bottom:20px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:6px;color:var(--text-secondary);">
                <span>Plan Subtotal</span><span>${formatCurrency(plan.monthly_price)}</span>
              </div>
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;color:var(--accent-lime);">
                <span>Coupon Discount</span><span id="co-discount">-${formatCurrency(discountAmount)}</span>
              </div>
              <div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid var(--border-subtle);font-weight:800;font-size:1.08rem;">
                <span>Total Due</span><span id="co-total" style="color:var(--accent-orange);">${formatCurrency(finalAmount)}</span>
              </div>
            </div>

            ${isMember ? `
              <div class="form-group">
                <label class="form-label">Payment Method</label>
                <select id="checkout-method" class="form-select">
                  <option value="card">Credit / Debit Card (Instant Activation)</option>
                  <option value="upi">UPI / Instant Wallet</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
              <button id="checkout-confirm-btn" class="btn btn-primary" style="width:100%;">
                <i class="fa-solid fa-shield-halved"></i> Complete Payment &amp; Activate
              </button>
            ` : `
              <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:14px;">
                Continue to create your IRONFORGE member account with this plan &amp; coupon pre-applied.
              </p>
              <div style="display:flex;gap:12px;">
                <a id="co-register-link" href="/register?plan=${plan.id}&coupon=${encodeURIComponent(appliedCouponCode)}" class="btn btn-primary" style="flex:1;">
                  <i class="fa-solid fa-user-plus"></i> Create Account &amp; Join
                </a>
                <a href="/login?redirect=${encodeURIComponent('/plans')}" class="btn btn-outline">Sign In</a>
              </div>
            `}
          </div>
        </div>
      `;

      document.getElementById('checkout-close-btn').onclick = () => backdrop.classList.remove('active');

      document.getElementById('checkout-apply-coupon').onclick = async () => {
        const code = document.getElementById('checkout-coupon-input').value.trim().toUpperCase();
        const msgEl = document.getElementById('checkout-coupon-msg');
        if (!code) {
          appliedCouponCode = '';
          discountAmount = 0;
          finalAmount = Number(plan.monthly_price);
          document.getElementById('co-discount').textContent = `-${formatCurrency(0)}`;
          document.getElementById('co-total').textContent = formatCurrency(finalAmount);
          msgEl.innerHTML = '';
          return;
        }
        try {
          const res = await api('/api/public/coupons/validate', {
            method: 'POST',
            body: JSON.stringify({ code, plan_id: plan.id })
          });
          appliedCouponCode = res.code;
          discountAmount = res.discount_amount;
          finalAmount = res.final_amount;
          document.getElementById('co-discount').textContent = `-${formatCurrency(discountAmount)}`;
          document.getElementById('co-total').textContent = formatCurrency(finalAmount);
          msgEl.innerHTML = `<span style="color:var(--accent-lime);"><i class="fa-solid fa-check-circle"></i> ${escapeHtml(res.message)}</span>`;
          const regLink = document.getElementById('co-register-link');
          if (regLink) regLink.href = `/register?plan=${plan.id}&coupon=${encodeURIComponent(appliedCouponCode)}`;
        } catch (err) {
          appliedCouponCode = '';
          discountAmount = 0;
          finalAmount = Number(plan.monthly_price);
          document.getElementById('co-discount').textContent = `-${formatCurrency(0)}`;
          document.getElementById('co-total').textContent = formatCurrency(finalAmount);
          msgEl.innerHTML = `<span style="color:#f87171;"><i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(err.message)}</span>`;
        }
      };

      const confirmBtn = document.getElementById('checkout-confirm-btn');
      if (confirmBtn) {
        confirmBtn.onclick = async () => {
          confirmBtn.disabled = true;
          confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
          try {
            const method = document.getElementById('checkout-method').value;
            const res = await api('/api/member/checkout', {
              method: 'POST',
              body: JSON.stringify({
                plan_id: plan.id,
                coupon_code: appliedCouponCode,
                payment_method: method
              })
            });
            backdrop.classList.remove('active');
            toast(res.message || 'Membership activated!', 'success');
            if (onSuccess) onSuccess(res);
          } catch (err) {
            toast(err.message, 'error');
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fa-solid fa-shield-halved"></i> Complete Payment &amp; Activate';
          }
        };
      }
    };

    render();
    backdrop.classList.add('active');
  }

  function animateCounter(el, target) {
    const end = Number(target || 0);
    const duration = 1200;
    const startTime = performance.now();
    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(end * eased);
      el.textContent = current.toLocaleString('en-US') + (el.dataset.suffix || '');
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  return {
    escapeHtml,
    formatCurrency,
    formatDate,
    api,
    toast,
    confirmDialog,
    hideLoader,
    initPublicShell,
    openPlanCheckoutModal,
    animateCounter
  };
})();
