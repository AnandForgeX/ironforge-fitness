(() => {
  const { api, toast, escapeHtml, formatCurrency, formatDate, hideLoader, openPlanCheckoutModal } = IronForge;

  let state = null;
  let activeTab = 'overview';

  const sidebar = document.getElementById('member-sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  const content = document.getElementById('member-content');
  const titleEl = document.getElementById('topbar-title');

  // Hide sidebar toggle on desktop cleanly
  function syncToggleVisibility() {
    const btn = document.getElementById('sidebar-toggle');
    if (btn) btn.style.display = window.innerWidth <= 1024 ? 'grid' : 'none';
  }
  window.addEventListener('resize', syncToggleVisibility);
  syncToggleVisibility();

  document.getElementById('sidebar-toggle').onclick = () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  };
  overlay.onclick = () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  };

  async function loadDashboard() {
    try {
      state = await api('/api/member/dashboard');
      document.getElementById('member-name-label').textContent = state.user.full_name;
      document.getElementById('member-code-badge').textContent = `ID: ${state.member.member_code}`;

      const pill = document.getElementById('member-status-pill');
      const status = state.member.status || 'inactive';
      pill.className = `badge badge-${status}`;
      pill.textContent = status.toUpperCase();

      renderTab(activeTab);
    } catch (err) {
      toast(err.message, 'error');
      if (err.message.toLowerCase().includes('auth') || err.message.toLowerCase().includes('required')) {
        window.location.href = '/login';
      }
    } finally {
      hideLoader();
    }
  }

  function renderTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.sidebar-item[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    sidebar.classList.remove('open');
    overlay.classList.remove('active');

    const titles = {
      overview: 'MEMBER OVERVIEW',
      renew: 'MEMBERSHIP & RENEWAL',
      payments: 'PAYMENT HISTORY',
      coupons: 'AVAILABLE COUPONS',
      schedule: 'WORKOUT SCHEDULE',
      trainer: 'MY PERSONAL TRAINER',
      profile: 'PROFILE & SECURITY'
    };
    titleEl.textContent = titles[tab] || 'MEMBER PORTAL';

    if (!state) return;
    if (tab === 'overview') renderOverview();
    else if (tab === 'renew') renderRenew();
    else if (tab === 'payments') renderPayments();
    else if (tab === 'coupons') renderCoupons();
    else if (tab === 'schedule') renderSchedule();
    else if (tab === 'trainer') renderTrainer();
    else if (tab === 'profile') renderProfile();
  }

  function renderOverview() {
    const ms = state.membership;
    const daysLeft = ms ? Number(ms.days_remaining || 0) : 0;
    const totalDays = ms ? Number(ms.duration_days || 30) : 30;
    const pct = ms ? Math.min(100, Math.max(0, Math.round((daysLeft / totalDays) * 100))) : 0;

    content.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span>Membership Status</span><i class="fa-solid fa-shield-halved" style="color:var(--accent-lime);"></i></div>
          <div class="kpi-value" style="color:${state.member.status === 'active' ? 'var(--accent-lime)' : '#f87171'};">${escapeHtml(state.member.status.toUpperCase())}</div>
          <div class="kpi-sub">Member Code: ${escapeHtml(state.member.member_code)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Active Plan</span><i class="fa-solid fa-crown" style="color:var(--accent-orange);"></i></div>
          <div class="kpi-value" style="font-size:1.7rem;">${escapeHtml(ms ? ms.plan_name : 'No Active Plan')}</div>
          <div class="kpi-sub">${ms ? formatCurrency(ms.monthly_price) + ' / ' + escapeHtml(ms.duration_label) : 'Select a plan to get started'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Remaining Days</span><i class="fa-solid fa-hourglass-half" style="color:var(--accent-orange);"></i></div>
          <div class="kpi-value">${daysLeft} <span style="font-size:1.1rem;color:var(--text-secondary);">DAYS</span></div>
          <div class="kpi-sub">${ms ? 'Expires ' + formatDate(ms.expiry_date) : 'No expiry date'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Start &amp; Expiry</span><i class="fa-solid fa-calendar-days" style="color:var(--info);"></i></div>
          <div class="kpi-value" style="font-size:1.25rem;">${ms ? formatDate(ms.start_date) : '—'}</div>
          <div class="kpi-sub">Expiry: ${ms ? formatDate(ms.expiry_date) : '—'}</div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:24px;">
        <div class="glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <h2 style="font-family:var(--font-display);font-size:1.7rem;">ACTIVE <span style="color:var(--accent-orange);">MEMBERSHIP</span></h2>
            <button class="btn btn-primary btn-sm" id="ov-renew-btn"><i class="fa-solid fa-rotate"></i> Renew / Upgrade</button>
          </div>
          ${ms ? `
            <div style="margin-bottom:16px;">
              <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:6px;">
                <span style="color:var(--text-secondary);">Cycle Progress</span>
                <span style="color:var(--accent-lime);font-weight:700;">${daysLeft} days left</span>
              </div>
              <div style="height:10px;background:rgba(255,255,255,0.06);border-radius:99px;overflow:hidden;">
                <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,var(--accent-orange),var(--accent-lime));"></div>
              </div>
            </div>
            <div style="font-size:0.9rem;color:var(--text-secondary);display:flex;flex-direction:column;gap:8px;">
              <div><strong style="color:var(--text-primary);">Gym Access:</strong> ${escapeHtml(ms.gym_access)}</div>
              <div><strong style="color:var(--text-primary);">Personal Training:</strong> ${escapeHtml(ms.personal_training)}</div>
              <div><strong style="color:var(--text-primary);">Included Facilities:</strong></div>
              <ul style="list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;">
                ${(ms.facilities || []).map(f => `<li><i class="fa-solid fa-check" style="color:var(--accent-lime);margin-right:6px;"></i>${escapeHtml(f)}</li>`).join('')}
              </ul>
            </div>
          ` : `
            <p style="color:var(--text-secondary);margin-bottom:16px;">You do not have an active membership yet. Activate one now with instant promo coupon discounts.</p>
            <button class="btn btn-primary" id="ov-choose-plan">Explore Plans</button>
          `}
        </div>

        <div class="glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <h2 style="font-family:var(--font-display);font-size:1.7rem;">RECENT <span style="color:var(--accent-lime);">CHECK-INS</span></h2>
            <span class="badge badge-info">${state.attendance.length} Logged</span>
          </div>
          ${state.attendance.length ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Date</th><th>Check-In</th><th>Notes</th></tr></thead>
                <tbody>
                  ${state.attendance.slice(0, 5).map(a => `
                    <tr>
                      <td>${formatDate(a.attendance_date)}</td>
                      <td style="font-family:var(--font-mono);font-size:0.82rem;">${escapeHtml(String(a.check_in_time).slice(11, 16))}</td>
                      <td>${escapeHtml(a.notes || 'Gym Visit')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : '<p style="color:var(--text-secondary);">No gym check-ins recorded yet.</p>'}
        </div>
      </div>
    `;

    const renewBtn = document.getElementById('ov-renew-btn') || document.getElementById('ov-choose-plan');
    if (renewBtn) renewBtn.onclick = () => renderTab('renew');
  }

  function renderRenew() {
    const authCtx = { authenticated: true, user: state.user };
    content.innerHTML = `
      <div style="margin-bottom:22px;">
        <h2 style="font-family:var(--font-display);font-size:2rem;">RENEW OR UPGRADE <span style="color:var(--accent-orange);">YOUR PLAN</span></h2>
        <p style="color:var(--text-secondary);">Renewing your current active plan extends your expiry date seamlessly. Switching plans activates immediately.</p>
      </div>
      <div class="grid-3">
        ${state.plans.map(plan => {
          const isCurrent = state.membership && Number(state.membership.plan_id) === Number(plan.id) && !state.membership.is_expired;
          return `
            <div class="glass-card plan-card ${plan.is_featured ? 'featured' : ''}">
              ${isCurrent ? '<span class="plan-badge">CURRENT PLAN</span>' : (plan.is_featured ? '<span class="plan-badge">POPULAR</span>' : '')}
              <div>
                <h3 class="plan-name">${escapeHtml(plan.name)}</h3>
                <p style="color:var(--text-secondary);font-size:0.88rem;">${escapeHtml(plan.tagline || '')}</p>
                <div class="plan-price-row">
                  <span class="plan-price">${formatCurrency(plan.monthly_price)}</span>
                  <span class="plan-duration">/ ${escapeHtml(plan.duration_label)}</span>
                </div>
                <div class="plan-meta">
                  <div><span>Personal Training</span><span>${escapeHtml(plan.personal_training)}</span></div>
                  <div><span>Gym Access</span><span>${escapeHtml(plan.gym_access)}</span></div>
                </div>
                <ul class="plan-features">
                  ${(plan.facilities || []).map(f => `<li><i class="fa-solid fa-check"></i><span>${escapeHtml(f)}</span></li>`).join('')}
                </ul>
              </div>
              <button class="btn btn-primary member-checkout-btn" data-plan-id="${plan.id}" style="width:100%;">
                <i class="fa-solid fa-bolt"></i> ${isCurrent ? 'Renew This Plan' : 'Select & Checkout'}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    content.querySelectorAll('.member-checkout-btn').forEach(btn => {
      btn.onclick = () => {
        const plan = state.plans.find(p => Number(p.id) === Number(btn.dataset.planId));
        if (plan) {
          openPlanCheckoutModal(plan, authCtx, () => {
            loadDashboard();
            renderTab('overview');
          });
        }
      };
    });
  }

  function renderPayments() {
    content.innerHTML = `
      <div class="glass-card">
        <h2 style="font-family:var(--font-display);font-size:1.9rem;margin-bottom:18px;">PAYMENT <span style="color:var(--accent-orange);">HISTORY</span></h2>
        ${state.payments.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Plan</th>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Coupon</th>
                  <th>Discount</th>
                  <th>Paid</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${state.payments.map(p => `
                  <tr>
                    <td style="font-family:var(--font-mono);color:var(--text-primary);">${escapeHtml(p.transaction_id)}</td>
                    <td>${escapeHtml(p.plan_name)}</td>
                    <td>${formatDate(p.paid_at)}</td>
                    <td style="text-transform:uppercase;font-size:0.8rem;">${escapeHtml(p.payment_method)}</td>
                    <td>${p.coupon_code ? `<code style="color:var(--accent-lime);">${escapeHtml(p.coupon_code)}</code>` : '—'}</td>
                    <td style="color:var(--accent-lime);">-${formatCurrency(p.discount_amount)}</td>
                    <td style="font-weight:700;color:var(--text-primary);">${formatCurrency(p.final_amount)}</td>
                    <td><span class="badge badge-${p.status}">${escapeHtml(p.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : '<p style="color:var(--text-secondary);">No payments recorded yet.</p>'}
      </div>
    `;
  }

  function renderCoupons() {
    content.innerHTML = `
      <div style="margin-bottom:20px;">
        <h2 style="font-family:var(--font-display);font-size:1.9rem;">AVAILABLE <span style="color:var(--accent-lime);">COUPONS</span></h2>
        <p style="color:var(--text-secondary);">Copy any active promo code and apply it when renewing or upgrading your membership.</p>
      </div>
      <div class="grid-3">
        ${state.coupons.length ? state.coupons.map(c => `
          <div class="coupon-card">
            <div>
              <span class="badge badge-success" style="margin-bottom:10px;">${c.discount_type === 'percentage' ? Number(c.discount_value) + '% OFF' : formatCurrency(c.discount_value) + ' OFF'}</span>
              <h3>${escapeHtml(c.description || 'Member Promo')}</h3>
              <p style="color:var(--text-secondary);font-size:0.85rem;margin-top:6px;">
                Min purchase: ${formatCurrency(c.min_purchase_amount)} &bull; Expires: ${formatDate(c.expiry_date)}
              </p>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <button class="coupon-code-pill copy-btn" data-code="${escapeHtml(c.code)}">
                <span>${escapeHtml(c.code)}</span><i class="fa-regular fa-copy"></i>
              </button>
              <button class="btn btn-primary btn-sm apply-now-btn">Redeem</button>
            </div>
          </div>
        `).join('') : '<p style="color:var(--text-secondary);">No active public coupons available.</p>'}
      </div>
    `;
    content.querySelectorAll('.copy-btn').forEach(b => {
      b.onclick = async () => {
        try { await navigator.clipboard.writeText(b.dataset.code); } catch {}
        toast(`Copied ${b.dataset.code}!`, 'success');
      };
    });
    content.querySelectorAll('.apply-now-btn').forEach(b => {
      b.onclick = () => renderTab('renew');
    });
  }

  function renderSchedule() {
    content.innerHTML = `
      <div style="margin-bottom:20px;">
        <h2 style="font-family:var(--font-display);font-size:1.9rem;">WEEKLY WORKOUT <span style="color:var(--accent-orange);">SCHEDULE</span></h2>
        <p style="color:var(--text-secondary);">Active coach-led training blocks available with your IRONFORGE access.</p>
      </div>
      <div class="grid-2">
        ${state.programs.map(prog => `
          <div class="glass-card" style="display:flex;gap:18px;align-items:flex-start;">
            <div class="icon-box" style="flex-shrink:0;margin:0;"><i class="fa-solid fa-dumbbell"></i></div>
            <div style="flex:1;">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:6px;">
                <span style="font-size:0.78rem;color:var(--accent-lime);font-weight:700;text-transform:uppercase;">${escapeHtml(prog.category)}</span>
                <span class="badge badge-info">${escapeHtml(prog.difficulty)}</span>
              </div>
              <h3 style="font-family:var(--font-display);font-size:1.5rem;margin-bottom:6px;">${escapeHtml(prog.title)}</h3>
              <p style="color:var(--text-secondary);font-size:0.88rem;margin-bottom:10px;">${escapeHtml(prog.description || '')}</p>
              <div style="font-size:0.84rem;color:var(--text-muted);display:flex;flex-wrap:wrap;gap:14px;">
                <span><i class="fa-solid fa-calendar" style="color:var(--accent-orange);"></i> ${escapeHtml(prog.schedule_days)}</span>
                <span><i class="fa-solid fa-clock" style="color:var(--accent-orange);"></i> ${escapeHtml(prog.schedule_time)} (${prog.duration_minutes} min)</span>
                <span><i class="fa-solid fa-user" style="color:var(--accent-lime);"></i> Coach ${escapeHtml(prog.trainer_name || 'TBA')}</span>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderTrainer() {
    const t = state.trainer;
    content.innerHTML = t ? `
      <div class="glass-card" style="max-width:780px;">
        <div style="display:grid;grid-template-columns:240px 1fr;gap:28px;align-items:center;">
          <img src="${escapeHtml(t.photo_url || '/images/trainer-marcus.jpg')}" alt="${escapeHtml(t.full_name)}" style="width:100%;height:280px;object-fit:cover;object-position:top;border-radius:16px;border:1px solid var(--border-orange);" />
          <div>
            <span class="eyebrow">${escapeHtml(t.specialization)}</span>
            <h2 style="font-family:var(--font-display);font-size:2.4rem;margin-bottom:6px;">${escapeHtml(t.full_name)}</h2>
            <p style="color:var(--accent-lime);font-weight:700;font-size:0.9rem;margin-bottom:12px;">${t.experience_years} Years Coaching Experience &bull; ${escapeHtml(t.certifications || '')}</p>
            <p style="color:var(--text-secondary);margin-bottom:18px;">${escapeHtml(t.bio || '')}</p>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:0.9rem;color:var(--text-secondary);">
              <span><i class="fa-solid fa-envelope" style="color:var(--accent-orange);width:20px;"></i> ${escapeHtml(t.email)}</span>
              <span><i class="fa-solid fa-phone" style="color:var(--accent-orange);width:20px;"></i> ${escapeHtml(t.phone || 'On Request')}</span>
              <span><i class="fa-solid fa-clock" style="color:var(--accent-orange);width:20px;"></i> ${escapeHtml(t.availability)}</span>
            </div>
          </div>
        </div>
      </div>
    ` : `
      <div class="glass-card" style="max-width:600px;">
        <h2 style="font-family:var(--font-display);font-size:1.9rem;margin-bottom:10px;">NO TRAINER ASSIGNED YET</h2>
        <p style="color:var(--text-secondary);margin-bottom:18px;">You don't have an assigned personal trainer yet. Explore our coaching roster or request a pairing via the Contact page.</p>
        <a href="/trainers" class="btn btn-primary">View Coaches</a>
      </div>
    `;
  }

  function renderProfile() {
    const u = state.user;
    const m = state.member;
    content.innerHTML = `
      <div class="grid-2" style="align-items:start;">
        <div class="glass-card">
          <h2 style="font-family:var(--font-display);font-size:1.8rem;margin-bottom:18px;">PROFILE <span style="color:var(--accent-orange);">INFORMATION</span></h2>
          <form id="member-profile-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Full Name</label>
                <input type="text" id="prof-name" class="form-control" value="${escapeHtml(u.full_name)}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Email (Read Only)</label>
                <input type="email" class="form-control" value="${escapeHtml(u.email)}" disabled />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Phone</label>
                <input type="tel" id="prof-phone" class="form-control" value="${escapeHtml(m.phone || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Gender</label>
                <select id="prof-gender" class="form-select">
                  <option value="" ${!m.gender ? 'selected' : ''}>Select</option>
                  <option value="Male" ${m.gender === 'Male' ? 'selected' : ''}>Male</option>
                  <option value="Female" ${m.gender === 'Female' ? 'selected' : ''}>Female</option>
                  <option value="Non-Binary" ${m.gender === 'Non-Binary' ? 'selected' : ''}>Non-Binary</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Date of Birth</label>
                <input type="date" id="prof-dob" class="form-control" value="${escapeHtml(m.date_of_birth ? String(m.date_of_birth).slice(0, 10) : '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Emergency Contact</label>
                <input type="text" id="prof-emergency" class="form-control" value="${escapeHtml(m.emergency_contact || '')}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Address</label>
              <input type="text" id="prof-address" class="form-control" value="${escapeHtml(m.address || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Fitness Goal</label>
              <input type="text" id="prof-goal" class="form-control" value="${escapeHtml(m.fitness_goal || '')}" />
            </div>
            <button type="submit" class="btn btn-primary"><i class="fa-solid fa-save"></i> Save Profile</button>
          </form>
        </div>

        <div class="glass-card">
          <h2 style="font-family:var(--font-display);font-size:1.8rem;margin-bottom:18px;">CHANGE <span style="color:var(--accent-lime);">PASSWORD</span></h2>
          <form id="member-password-form">
            <div class="form-group">
              <label class="form-label">Current Password</label>
              <input type="password" id="pwd-current" class="form-control" required />
            </div>
            <div class="form-group">
              <label class="form-label">New Password</label>
              <input type="password" id="pwd-new" class="form-control" placeholder="8+ chars, A-z, 0-9, !@#" required />
            </div>
            <div class="form-group">
              <label class="form-label">Confirm New Password</label>
              <input type="password" id="pwd-confirm" class="form-control" required />
            </div>
            <button type="submit" class="btn btn-lime"><i class="fa-solid fa-key"></i> Update Password</button>
          </form>
        </div>
      </div>
    `;

    document.getElementById('member-profile-form').onsubmit = async e => {
      e.preventDefault();
      try {
        const res = await api('/api/member/profile', {
          method: 'PUT',
          body: JSON.stringify({
            full_name: document.getElementById('prof-name').value.trim(),
            phone: document.getElementById('prof-phone').value.trim(),
            gender: document.getElementById('prof-gender').value,
            date_of_birth: document.getElementById('prof-dob').value || null,
            emergency_contact: document.getElementById('prof-emergency').value.trim(),
            address: document.getElementById('prof-address').value.trim(),
            fitness_goal: document.getElementById('prof-goal').value.trim()
          })
        });
        toast(res.message, 'success');
        loadDashboard();
      } catch (err) {
        toast(err.message, 'error');
      }
    };

    document.getElementById('member-password-form').onsubmit = async e => {
      e.preventDefault();
      const newPwd = document.getElementById('pwd-new').value;
      if (newPwd !== document.getElementById('pwd-confirm').value) {
        toast('New passwords do not match.', 'error');
        return;
      }
      try {
        const res = await api('/api/member/password', {
          method: 'PUT',
          body: JSON.stringify({
            current_password: document.getElementById('pwd-current').value,
            new_password: newPwd
          })
        });
        toast(res.message, 'success');
        e.target.reset();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  }

  document.querySelectorAll('.sidebar-item[data-tab]').forEach(btn => {
    btn.onclick = () => renderTab(btn.dataset.tab);
  });

  document.getElementById('member-logout-btn').onclick = async () => {
    await api('/api/auth/logout', { method: 'POST' });
    toast('Logged out.', 'success');
    setTimeout(() => { window.location.href = '/login'; }, 400);
  };

  loadDashboard();
})();
