/* ============================================================================
   IRONFORGE FITNESS — Admin Main Controller
   (Auth Gate, Overview KPIs/Charts, Members CRUD, Plans CRUD, Payments CRUD)
   ============================================================================ */

(() => {
  const { api, toast, confirmDialog, escapeHtml, formatCurrency, formatDate, hideLoader } = IronForge;
  const { renderChart, loadCoupons, loadTrainers, loadPrograms, loadAttendance, loadEnquiries, loadReports, loadSettings } = AdminModules;

  const content = document.getElementById('admin-content');
  const titleEl = document.getElementById('admin-topbar-title');
  const sidebar = document.getElementById('admin-sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  const modalBackdrop = document.getElementById('admin-modal-backdrop');
  const modalBox = document.getElementById('admin-modal-box');

  const chartRegistry = {};
  let activeSection = 'overview';
  let memberPage = 1;

  function syncToggle() {
    const btn = document.getElementById('admin-sidebar-toggle');
    if (btn) btn.style.display = window.innerWidth <= 1024 ? 'grid' : 'none';
  }
  window.addEventListener('resize', syncToggle);
  syncToggle();

  document.getElementById('admin-sidebar-toggle').onclick = () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  };
  overlay.onclick = () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  };

  function openModal(html, large = false) {
    modalBox.className = large ? 'modal-box modal-lg' : 'modal-box';
    modalBox.innerHTML = html;
    modalBackdrop.classList.add('active');
    modalBox.querySelectorAll('[data-close]').forEach(el => {
      el.onclick = closeModal;
    });
  }

  function closeModal() {
    modalBackdrop.classList.remove('active');
  }

  modalBackdrop.addEventListener('click', e => {
    if (e.target === modalBackdrop) closeModal();
  });

  async function init() {
    try {
      const me = await api('/api/auth/me');
      if (!me.authenticated || me.user.role !== 'admin') {
        window.location.href = '/login';
        return;
      }
      document.getElementById('admin-user-label').textContent = me.user.full_name;
      await navigate('overview');
    } catch (err) {
      toast(err.message, 'error');
      window.location.href = '/login';
    } finally {
      hideLoader();
    }
  }

  async function navigate(section) {
    activeSection = section;
    document.querySelectorAll('.sidebar-item[data-section]').forEach(b => {
      b.classList.toggle('active', b.dataset.section === section);
    });
    sidebar.classList.remove('open');
    overlay.classList.remove('active');

    const titles = {
      overview: 'DASHBOARD OVERVIEW',
      members: 'MEMBER MANAGEMENT',
      plans: 'MEMBERSHIP PLANS',
      payments: 'PAYMENTS & TRANSACTIONS',
      coupons: 'COUPONS & DISCOUNTS',
      trainers: 'TRAINER MANAGEMENT',
      programs: 'WORKOUT PROGRAMS',
      attendance: 'ATTENDANCE MANAGEMENT',
      enquiries: 'ENQUIRIES & LEADS',
      reports: 'REPORTS & ANALYTICS',
      settings: 'WEBSITE SETTINGS'
    };
    titleEl.textContent = titles[section] || 'ADMIN DASHBOARD';

    try {
      if (section === 'overview') await loadOverview();
      else if (section === 'members') await loadMembers();
      else if (section === 'plans') await loadPlans();
      else if (section === 'payments') await loadPayments();
      else if (section === 'coupons') await loadCoupons(content, openModal, closeModal);
      else if (section === 'trainers') await loadTrainers(content, openModal, closeModal);
      else if (section === 'programs') await loadPrograms(content, openModal, closeModal);
      else if (section === 'attendance') await loadAttendance(content, openModal, closeModal);
      else if (section === 'enquiries') await loadEnquiries(content, openModal, closeModal);
      else if (section === 'reports') await loadReports(content, chartRegistry);
      else if (section === 'settings') await loadSettings(content);
    } catch (err) {
      toast('Error loading section: ' + err.message, 'error');
    }
  }

  // ==========================================================================
  // 1. OVERVIEW
  // ==========================================================================
  async function loadOverview() {
    const data = await api('/api/admin/overview');
    const k = data.kpis;
    const c = data.charts;

    content.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span>Total Members</span><i class="fa-solid fa-users" style="color:var(--info);"></i></div>
          <div class="kpi-value">${k.totalMembers}</div>
          <div class="kpi-sub">Registered club profiles</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Active Members</span><i class="fa-solid fa-bolt" style="color:var(--accent-lime);"></i></div>
          <div class="kpi-value" style="color:var(--accent-lime);">${k.activeMembers}</div>
          <div class="kpi-sub">Current valid access</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Expired Memberships</span><i class="fa-solid fa-triangle-exclamation" style="color:var(--danger);"></i></div>
          <div class="kpi-value" style="color:#f87171;">${k.expiredMemberships}</div>
          <div class="kpi-sub">Needs renewal follow-up</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Monthly Revenue</span><i class="fa-solid fa-dollar-sign" style="color:var(--accent-orange);"></i></div>
          <div class="kpi-value" style="color:var(--accent-orange);">${formatCurrency(k.monthlyRevenue)}</div>
          <div class="kpi-sub">Total lifetime: ${formatCurrency(k.totalRevenue)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>Pending Payments</span><i class="fa-solid fa-clock" style="color:var(--warning);"></i></div>
          <div class="kpi-value" style="color:#fbbf24;">${k.pendingPaymentsCount}</div>
          <div class="kpi-sub">Value: ${formatCurrency(k.pendingPaymentsAmount)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span>New Registrations</span><i class="fa-solid fa-user-plus" style="color:var(--accent-lime);"></i></div>
          <div class="kpi-value">${k.newRegistrations}</div>
          <div class="kpi-sub">Last 30 days</div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:24px;">
        <div class="glass-card">
          <h3 style="margin-bottom:14px;">Monthly Revenue Trend</h3>
          <canvas id="ov-rev-chart" height="210"></canvas>
        </div>
        <div class="glass-card">
          <h3 style="margin-bottom:14px;">Membership Status Distribution</h3>
          <canvas id="ov-status-chart" height="210"></canvas>
        </div>
      </div>

      <div class="grid-2">
        <div class="glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <h3>Recent Payments</h3>
            <button class="btn btn-outline btn-sm" id="ov-goto-pay">View All</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Member</th><th>Plan</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                ${data.recentPayments.map(p => `
                  <tr>
                    <td><strong style="color:var(--text-primary);">${escapeHtml(p.member_name)}</strong><div style="font-size:0.75rem;">${escapeHtml(p.transaction_id)}</div></td>
                    <td>${escapeHtml(p.plan_name)}</td>
                    <td style="font-weight:700;">${formatCurrency(p.final_amount)}</td>
                    <td><span class="badge badge-${p.status}">${escapeHtml(p.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <h3>Recent Enquiries</h3>
            <button class="btn btn-outline btn-sm" id="ov-goto-enq">Manage</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Name</th><th>Subject</th><th>Status</th></tr></thead>
              <tbody>
                ${data.recentEnquiries.map(e => `
                  <tr>
                    <td><strong style="color:var(--text-primary);">${escapeHtml(e.full_name)}</strong><div style="font-size:0.75rem;">${escapeHtml(e.email)}</div></td>
                    <td>${escapeHtml(e.subject)}</td>
                    <td><span class="badge badge-${e.status}">${escapeHtml(e.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('ov-goto-pay').onclick = () => navigate('payments');
    document.getElementById('ov-goto-enq').onclick = () => navigate('enquiries');

    Chart.defaults.color = '#a1a1b0';
    Chart.defaults.borderColor = 'rgba(255,255,255,0.08)';

    renderChart('ov-rev-chart', {
      type: 'line',
      data: {
        labels: c.monthlyRevenue.map(b => b.label),
        datasets: [{
          label: 'Revenue ($)',
          data: c.monthlyRevenue.map(b => b.value),
          borderColor: '#ff5a1f',
          backgroundColor: 'rgba(255,90,31,0.16)',
          fill: true,
          tension: 0.35
        }]
      }
    }, chartRegistry);

    renderChart('ov-status-chart', {
      type: 'doughnut',
      data: {
        labels: ['Active', 'Expired', 'Inactive'],
        datasets: [{
          data: [c.statusBreakdown.active, c.statusBreakdown.expired, c.statusBreakdown.inactive],
          backgroundColor: ['#b8f500', '#ef4444', '#6c6c7d'],
          borderWidth: 0
        }]
      }
    }, chartRegistry);
  }

  // ==========================================================================
  // 2. MEMBERS MANAGEMENT
  // ==========================================================================
  async function loadMembers() {
    const [{ plans }, { trainers }] = await Promise.all([
      api('/api/admin/plans'),
      api('/api/admin/trainers')
    ]);

    content.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-filters">
          <input type="text" id="mem-search" class="form-control" style="width:240px;" placeholder="Search name, email, code..." />
          <select id="mem-status-filter" class="form-select" style="width:auto;">
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
          <select id="mem-plan-filter" class="form-select" style="width:auto;">
            <option value="">All Plans</option>
            ${plans.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" id="add-member-btn"><i class="fa-solid fa-user-plus"></i> Add Member</button>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Code</th>
              <th>Plan</th>
              <th>Expiry / Days</th>
              <th>Trainer</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="members-tbody"></tbody>
        </table>
        <div class="pagination-bar" id="members-pagination"></div>
      </div>
    `;

    async function fetchMembers(page = 1) {
      memberPage = page;
      const params = new URLSearchParams({
        page,
        limit: 8,
        search: document.getElementById('mem-search').value.trim(),
        status: document.getElementById('mem-status-filter').value,
        plan_id: document.getElementById('mem-plan-filter').value
      });

      const res = await api('/api/admin/members?' + params.toString());
      const tbody = document.getElementById('members-tbody');

      if (!res.members.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;">No members found.</td></tr>';
      } else {
        tbody.innerHTML = res.members.map(m => `
          <tr>
            <td>
              <strong style="color:var(--text-primary);">${escapeHtml(m.full_name)}</strong>
              <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(m.email)}</div>
            </td>
            <td style="font-family:var(--font-mono);font-size:0.82rem;">${escapeHtml(m.member_code)}</td>
            <td>${escapeHtml(m.current_plan_name)}</td>
            <td>
              ${m.expiry_date ? `${formatDate(m.expiry_date)} <div style="font-size:0.75rem;color:${m.days_remaining > 5 ? 'var(--accent-lime)' : '#f87171'};">${m.days_remaining}d left</div>` : '—'}
            </td>
            <td>${escapeHtml(m.trainer_name || 'Unassigned')}</td>
            <td><span class="badge badge-${m.status}">${escapeHtml(m.status)}</span></td>
            <td>
              <div style="display:flex;flex-wrap:wrap;gap:5px;">
                <button class="btn btn-outline btn-sm view-mem" data-id="${m.id}" title="View Details & Payments"><i class="fa-solid fa-eye"></i></button>
                <button class="btn btn-outline btn-sm edit-mem" data-id="${m.id}" title="Edit Member"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-outline btn-sm extend-mem" data-id="${m.id}" title="Extend Membership"><i class="fa-solid fa-calendar-plus"></i></button>
                <button class="btn btn-outline btn-sm toggle-mem" data-id="${m.id}" data-status="${m.status}" title="Activate / Deactivate"><i class="fa-solid fa-power-off"></i></button>
                <button class="btn btn-danger btn-sm del-mem" data-id="${m.id}" title="Delete Member"><i class="fa-solid fa-trash"></i></button>
              </div>
            </td>
          </tr>
        `).join('');
      }

      const pg = res.pagination;
      document.getElementById('members-pagination').innerHTML = `
        <span>Showing page ${pg.page} of ${pg.totalPages} (${pg.total} members)</span>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-outline btn-sm" id="pg-prev" ${pg.page <= 1 ? 'disabled' : ''}>Prev</button>
          <button class="btn btn-outline btn-sm" id="pg-next" ${pg.page >= pg.totalPages ? 'disabled' : ''}>Next</button>
        </div>
      `;
      document.getElementById('pg-prev').onclick = () => fetchMembers(pg.page - 1);
      document.getElementById('pg-next').onclick = () => fetchMembers(pg.page + 1);

      // Row Actions
      tbody.querySelectorAll('.view-mem').forEach(b => b.onclick = () => viewMemberModal(b.dataset.id));
      tbody.querySelectorAll('.edit-mem').forEach(b => b.onclick = () => openMemberForm(res.members.find(x => x.id === Number(b.dataset.id))));
      tbody.querySelectorAll('.extend-mem').forEach(b => b.onclick = () => openExtendModal(res.members.find(x => x.id === Number(b.dataset.id))));
      tbody.querySelectorAll('.toggle-mem').forEach(b => {
        b.onclick = async () => {
          const nextStatus = b.dataset.status === 'active' ? 'inactive' : 'active';
          await api(`/api/admin/members/${b.dataset.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
          toast(`Member set to ${nextStatus}.`, 'success');
          fetchMembers(memberPage);
        };
      });
      tbody.querySelectorAll('.del-mem').forEach(b => {
        b.onclick = async () => {
          const ok = await confirmDialog({ title: 'Delete Member', message: 'This permanently deletes the member, their memberships, and payment logs.', confirmText: 'Delete', danger: true });
          if (!ok) return;
          await api(`/api/admin/members/${b.dataset.id}`, { method: 'DELETE' });
          toast('Member deleted.', 'success');
          fetchMembers(memberPage);
        };
      });
    }

    async function viewMemberModal(id) {
      const detail = await api(`/api/admin/members/${id}`);
      const m = detail.member;
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(m.full_name)} — ${escapeHtml(m.member_code)}</h3>
          <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px;font-size:0.9rem;">
            <div><strong>Email:</strong> ${escapeHtml(m.email)}</div>
            <div><strong>Phone:</strong> ${escapeHtml(m.phone || '—')}</div>
            <div><strong>Status:</strong> <span class="badge badge-${m.status}">${escapeHtml(m.status)}</span></div>
            <div><strong>Trainer:</strong> ${escapeHtml(m.trainer_name || 'Unassigned')}</div>
            <div><strong>Fitness Goal:</strong> ${escapeHtml(m.fitness_goal || '—')}</div>
            <div><strong>Joined:</strong> ${formatDate(m.joined_at)}</div>
          </div>
          <h4 style="margin-bottom:8px;">Membership History</h4>
          <div class="table-wrap" style="margin-bottom:18px;">
            <table class="data-table">
              <thead><tr><th>Plan</th><th>Start</th><th>Expiry</th><th>Status</th></tr></thead>
              <tbody>
                ${detail.memberships.map(ms => `<tr><td>${escapeHtml(ms.plan_name)}</td><td>${formatDate(ms.start_date)}</td><td>${formatDate(ms.expiry_date)}</td><td><span class="badge badge-${ms.status}">${ms.status}</span></td></tr>`).join('') || '<tr><td colspan="4">No memberships</td></tr>'}
              </tbody>
            </table>
          </div>
          <h4 style="margin-bottom:8px;">Individual Payment History</h4>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Txn ID</th><th>Plan</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                ${detail.payments.map(p => `<tr><td style="font-family:var(--font-mono);font-size:0.78rem;">${escapeHtml(p.transaction_id)}</td><td>${escapeHtml(p.plan_name)}</td><td>${formatCurrency(p.final_amount)}</td><td>${escapeHtml(p.payment_method)}</td><td>${formatDate(p.paid_at)}</td><td><span class="badge badge-${p.status}">${p.status}</span></td></tr>`).join('') || '<tr><td colspan="6">No payments</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `, true);
    }

    function openExtendModal(m) {
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">EXTEND MEMBERSHIP</h3>
          <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form id="extend-form" class="modal-body">
          <p style="color:var(--text-secondary);margin-bottom:14px;">Member: <strong style="color:var(--text-primary);">${escapeHtml(m.full_name)}</strong> &bull; Current Expiry: ${m.expiry_date ? formatDate(m.expiry_date) : 'None'}</p>
          ${!m.membership_id ? `
            <div class="form-group">
              <label class="form-label">Select Plan to Activate *</label>
              <select id="ext-plan" class="form-select" required>
                ${plans.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${formatCurrency(p.monthly_price)})</option>`).join('')}
              </select>
            </div>
          ` : `
            <div class="form-group">
              <label class="form-label">Add Days</label>
              <input type="number" id="ext-days" class="form-control" value="30" />
            </div>
            <div class="form-group">
              <label class="form-label">Or Set Exact New Expiry Date</label>
              <input type="date" id="ext-date" class="form-control" />
            </div>
          `}
          <div class="modal-footer" style="padding:12px 0 0;">
            <button type="button" class="btn btn-outline btn-sm" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Update Expiry</button>
          </div>
        </form>
      `);

      document.getElementById('extend-form').onsubmit = async e => {
        e.preventDefault();
        try {
          const payload = !m.membership_id
            ? { plan_id: Number(document.getElementById('ext-plan').value) }
            : {
                extend_days: Number(document.getElementById('ext-days').value || 30),
                new_expiry_date: document.getElementById('ext-date').value || null
              };
          const res = await api(`/api/admin/members/${m.id}/extend`, { method: 'POST', body: JSON.stringify(payload) });
          toast(res.message, 'success');
          closeModal();
          fetchMembers(memberPage);
        } catch (err) { toast(err.message, 'error'); }
      };
    }

    function openMemberForm(member = null) {
      const isEdit = Boolean(member);
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? 'EDIT MEMBER' : 'ADD NEW MEMBER'}</h3>
          <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form id="member-form" class="modal-body">
          <div class="form-row">
            <div class="form-group"><label class="form-label">Full Name *</label><input id="mf-name" class="form-control" value="${escapeHtml(member ? member.full_name : '')}" required /></div>
            <div class="form-group"><label class="form-label">Email *</label><input type="email" id="mf-email" class="form-control" value="${escapeHtml(member ? member.email : '')}" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Phone</label><input id="mf-phone" class="form-control" value="${escapeHtml(member ? member.phone : '')}" /></div>
            <div class="form-group">
              <label class="form-label">Assigned Trainer</label>
              <select id="mf-trainer" class="form-select">
                <option value="">None</option>
                ${trainers.map(t => `<option value="${t.id}" ${member && Number(member.assigned_trainer_id) === Number(t.id) ? 'selected' : ''}>${escapeHtml(t.full_name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Fitness Goal</label><input id="mf-goal" class="form-control" value="${escapeHtml(member ? member.fitness_goal : '')}" /></div>
            <div class="form-group">
              <label class="form-label">Status</label>
              <select id="mf-status" class="form-select">
                ${['active', 'inactive', 'expired', 'suspended'].map(s => `<option value="${s}" ${member && member.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
          ${!isEdit ? `
            <div class="form-row">
              <div class="form-group"><label class="form-label">Password (default: Member@1234)</label><input type="password" id="mf-pwd" class="form-control" placeholder="Member@1234" /></div>
              <div class="form-group">
                <label class="form-label">Initial Membership Plan</label>
                <select id="mf-plan" class="form-select">
                  <option value="">No Plan Yet</option>
                  ${plans.filter(p => p.is_active).map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${formatCurrency(p.monthly_price)})</option>`).join('')}
                </select>
              </div>
            </div>
          ` : ''}
          <div class="modal-footer" style="padding:12px 0 0;">
            <button type="button" class="btn btn-outline btn-sm" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${isEdit ? 'Save Member' : 'Create Member'}</button>
          </div>
        </form>
      `);

      document.getElementById('member-form').onsubmit = async e => {
        e.preventDefault();
        const payload = {
          full_name: document.getElementById('mf-name').value.trim(),
          email: document.getElementById('mf-email').value.trim(),
          phone: document.getElementById('mf-phone').value.trim(),
          assigned_trainer_id: document.getElementById('mf-trainer').value || null,
          fitness_goal: document.getElementById('mf-goal').value.trim(),
          status: document.getElementById('mf-status').value
        };
        if (!isEdit) {
          const pwd = document.getElementById('mf-pwd').value;
          if (pwd) payload.password = pwd;
          const pId = document.getElementById('mf-plan').value;
          if (pId) payload.plan_id = Number(pId);
        }
        try {
          if (isEdit) await api(`/api/admin/members/${member.id}`, { method: 'PUT', body: JSON.stringify(payload) });
          else await api('/api/admin/members', { method: 'POST', body: JSON.stringify(payload) });
          toast(isEdit ? 'Member updated.' : 'Member created.', 'success');
          closeModal();
          fetchMembers(isEdit ? memberPage : 1);
        } catch (err) { toast(err.message, 'error'); }
      };
    }

    document.getElementById('add-member-btn').onclick = () => openMemberForm();
    document.getElementById('mem-search').oninput = () => fetchMembers(1);
    document.getElementById('mem-status-filter').onchange = () => fetchMembers(1);
    document.getElementById('mem-plan-filter').onchange = () => fetchMembers(1);

    await fetchMembers(1);
  }

  // ==========================================================================
  // 3. MEMBERSHIP PLANS MANAGEMENT
  // ==========================================================================
  async function loadPlans() {
    const { plans } = await api('/api/admin/plans');
    content.innerHTML = `
      <div class="toolbar">
        <div>
          <h2 style="font-family:var(--font-display);font-size:1.9rem;">MEMBERSHIP <span style="color:var(--accent-orange);">PLANS</span></h2>
          <p style="color:var(--text-secondary);font-size:0.88rem;">Changes made here reflect immediately on the public Membership Plans page and checkout.</p>
        </div>
        <button class="btn btn-primary" id="add-plan-btn"><i class="fa-solid fa-plus"></i> Create Plan</button>
      </div>

      <div class="grid-3">
        ${plans.map(p => `
          <div class="glass-card plan-card ${p.is_featured ? 'featured' : ''}">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="badge ${p.is_active ? 'badge-active' : 'badge-inactive'}">${p.is_active ? 'Active' : 'Inactive'}</span>
                ${p.is_featured ? '<span class="badge badge-info">Featured</span>' : ''}
              </div>
              <h3 class="plan-name">${escapeHtml(p.name)}</h3>
              <div class="plan-price-row">
                <span class="plan-price">${formatCurrency(p.monthly_price)}</span>
                <span class="plan-duration">/ ${escapeHtml(p.duration_label)} (${p.duration_days}d)</span>
              </div>
              <div class="plan-meta">
                <div><span>PT</span><span>${escapeHtml(p.personal_training)}</span></div>
                <div><span>Access</span><span>${escapeHtml(p.gym_access)}</span></div>
              </div>
              <ul class="plan-features">
                ${(p.facilities || []).map(f => `<li><i class="fa-solid fa-check"></i><span>${escapeHtml(f)}</span></li>`).join('')}
              </ul>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-outline btn-sm edit-plan" data-id="${p.id}" style="flex:1;"><i class="fa-solid fa-pen"></i> Edit</button>
              <button class="btn btn-outline btn-sm toggle-plan" data-id="${p.id}" title="Toggle Active"><i class="fa-solid fa-power-off"></i></button>
              <button class="btn btn-danger btn-sm del-plan" data-id="${p.id}"><i class="fa-solid fa-trash"></i></button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    function openPlanForm(plan = null) {
      const isEdit = Boolean(plan);
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? 'EDIT MEMBERSHIP PLAN' : 'CREATE MEMBERSHIP PLAN'}</h3>
          <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form id="plan-form" class="modal-body">
          <div class="form-row">
            <div class="form-group"><label class="form-label">Plan Name *</label><input id="pl-name" class="form-control" value="${escapeHtml(plan ? plan.name : '')}" required /></div>
            <div class="form-group"><label class="form-label">Monthly Price ($) *</label><input type="number" step="0.01" id="pl-price" class="form-control" value="${plan ? plan.monthly_price : '69'}" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Duration (Days) *</label><input type="number" id="pl-days" class="form-control" value="${plan ? plan.duration_days : '30'}" required /></div>
            <div class="form-group"><label class="form-label">Duration Label *</label><input id="pl-label" class="form-control" value="${escapeHtml(plan ? plan.duration_label : '1 Month')}" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Personal Training</label><input id="pl-pt" class="form-control" value="${escapeHtml(plan ? plan.personal_training : '')}" /></div>
            <div class="form-group"><label class="form-label">Gym Access Details</label><input id="pl-access" class="form-control" value="${escapeHtml(plan ? plan.gym_access : '')}" /></div>
          </div>
          <div class="form-group"><label class="form-label">Tagline</label><input id="pl-tagline" class="form-control" value="${escapeHtml(plan ? plan.tagline : '')}" /></div>
          <div class="form-group"><label class="form-label">Facilities (comma-separated)</label><textarea id="pl-fac" class="form-control" rows="3">${escapeHtml(plan ? (plan.facilities || []).join(', ') : '')}</textarea></div>
          <div class="form-row">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="pl-feat" ${plan && plan.is_featured ? 'checked' : ''} /> Featured Plan</label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="pl-act" ${!plan || plan.is_active ? 'checked' : ''} /> Active</label>
          </div>
          <div class="modal-footer" style="padding:14px 0 0;">
            <button type="button" class="btn btn-outline btn-sm" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save Plan</button>
          </div>
        </form>
      `);

      document.getElementById('plan-form').onsubmit = async e => {
        e.preventDefault();
        const payload = {
          name: document.getElementById('pl-name').value.trim(),
          monthly_price: Number(document.getElementById('pl-price').value),
          duration_days: Number(document.getElementById('pl-days').value),
          duration_label: document.getElementById('pl-label').value.trim(),
          personal_training: document.getElementById('pl-pt').value.trim(),
          gym_access: document.getElementById('pl-access').value.trim(),
          tagline: document.getElementById('pl-tagline').value.trim(),
          facilities: document.getElementById('pl-fac').value.split(',').map(s => s.trim()).filter(Boolean),
          is_featured: document.getElementById('pl-feat').checked,
          is_active: document.getElementById('pl-act').checked
        };
        try {
          if (isEdit) await api(`/api/admin/plans/${plan.id}`, { method: 'PUT', body: JSON.stringify(payload) });
          else await api('/api/admin/plans', { method: 'POST', body: JSON.stringify(payload) });
          toast('Membership plan saved.', 'success');
          closeModal();
          loadPlans();
        } catch (err) { toast(err.message, 'error'); }
      };
    }

    document.getElementById('add-plan-btn').onclick = () => openPlanForm();
    content.querySelectorAll('.edit-plan').forEach(b => b.onclick = () => openPlanForm(plans.find(p => p.id === Number(b.dataset.id))));
    content.querySelectorAll('.toggle-plan').forEach(b => {
      b.onclick = async () => {
        const res = await api(`/api/admin/plans/${b.dataset.id}/toggle`, { method: 'PATCH' });
        toast(res.message, 'success');
        loadPlans();
      };
    });
    content.querySelectorAll('.del-plan').forEach(b => {
      b.onclick = async () => {
        const ok = await confirmDialog({ title: 'Delete Plan', message: 'Delete this membership plan?', confirmText: 'Delete', danger: true });
        if (!ok) return;
        try {
          await api(`/api/admin/plans/${b.dataset.id}`, { method: 'DELETE' });
          toast('Plan deleted.', 'success');
          loadPlans();
        } catch (err) { toast(err.message, 'error'); }
      };
    });
  }

  // ==========================================================================
  // 4. PAYMENTS MANAGEMENT
  // ==========================================================================
  async function loadPayments() {
    const [{ members }, { plans }] = await Promise.all([
      api('/api/admin/members?limit=100'),
      api('/api/admin/plans')
    ]);

    content.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-filters">
          <input type="text" id="pay-search" class="form-control" style="width:240px;" placeholder="Search Txn ID, member..." />
          <select id="pay-status-filter" class="form-select" style="width:auto;">
            <option value="all">All Transactions</option>
            <option value="completed">Successful (Completed)</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
        <button class="btn btn-primary" id="record-payment-btn"><i class="fa-solid fa-plus"></i> Record Payment</button>
      </div>

      <div id="gateway-status-banner" style="background:rgba(184,245,0,0.06);border:1px solid var(--border-lime);border-radius:12px;padding:12px 16px;margin-bottom:18px;font-size:0.86rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"></div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Transaction ID</th>
              <th>Member</th>
              <th>Plan</th>
              <th>Method / Gateway</th>
              <th>Original</th>
              <th>Discount</th>
              <th>Final Amount</th>
              <th>Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody id="payments-tbody"></tbody>
        </table>
      </div>
    `;

    async function fetchPayments() {
      const params = new URLSearchParams({
        status: document.getElementById('pay-status-filter').value,
        search: document.getElementById('pay-search').value.trim()
      });
      const res = await api('/api/admin/payments?' + params.toString());

      document.getElementById('gateway-status-banner').innerHTML = `
        <span><i class="fa-solid fa-plug-circle-check" style="color:var(--accent-lime);margin-right:8px;"></i><strong>Payment Gateway Architecture:</strong> Active Mode = <code>${escapeHtml(res.gatewayConfig.mode.toUpperCase())}</code> (Stripe &amp; Razorpay adapters ready via .env)</span>
        <span style="color:var(--text-secondary);">Showing ${res.payments.length} transactions</span>
      `;

      const tbody = document.getElementById('payments-tbody');
      tbody.innerHTML = res.payments.map(p => `
        <tr>
          <td style="font-family:var(--font-mono);color:var(--text-primary);font-size:0.82rem;">${escapeHtml(p.transaction_id)}</td>
          <td><strong>${escapeHtml(p.member_name)}</strong><div style="font-size:0.75rem;">${escapeHtml(p.member_code)}</div></td>
          <td>${escapeHtml(p.plan_name)}</td>
          <td style="text-transform:uppercase;font-size:0.78rem;">${escapeHtml(p.payment_method)} &bull; ${escapeHtml(p.gateway)}</td>
          <td>${formatCurrency(p.original_amount)}</td>
          <td style="color:var(--accent-lime);">${p.coupon_code ? escapeHtml(p.coupon_code) + ' (-' + formatCurrency(p.discount_amount) + ')' : '—'}</td>
          <td style="font-weight:700;color:var(--text-primary);">${formatCurrency(p.final_amount)}</td>
          <td>${formatDate(p.paid_at)}</td>
          <td><span class="badge badge-${p.status}">${escapeHtml(p.status)}</span></td>
          <td>
            ${p.status === 'pending' ? `<button class="btn btn-lime btn-sm mark-paid-btn" data-id="${p.id}">Mark Paid</button>` : '—'}
          </td>
        </tr>
      `).join('') || '<tr><td colspan="10" style="text-align:center;padding:24px;">No transactions match filters.</td></tr>';

      tbody.querySelectorAll('.mark-paid-btn').forEach(b => {
        b.onclick = async () => {
          await api(`/api/admin/payments/${b.dataset.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'completed' }) });
          toast('Payment marked completed & membership activated.', 'success');
          fetchPayments();
        };
      });
    }

    document.getElementById('record-payment-btn').onclick = () => {
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">RECORD PAYMENT / ENROLL</h3>
          <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form id="rec-pay-form" class="modal-body">
          <div class="form-group">
            <label class="form-label">Member *</label>
            <select id="rp-member" class="form-select" required>
              ${members.map(m => `<option value="${m.id}">${escapeHtml(m.full_name)} (${escapeHtml(m.member_code)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Membership Plan *</label>
            <select id="rp-plan" class="form-select" required>
              ${plans.filter(p => p.is_active).map(p => `<option value="${p.id}">${escapeHtml(p.name)} — ${formatCurrency(p.monthly_price)}</option>`).join('')}
            </select>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Coupon Code (Optional)</label><input id="rp-coupon" class="form-control" placeholder="IRON20" style="text-transform:uppercase;" /></div>
            <div class="form-group">
              <label class="form-label">Method</label>
              <select id="rp-method" class="form-select">
                <option value="card">Card</option>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-bottom:14px;">
            <input type="checkbox" id="rp-pending" /> Mark as Pending Invoice
          </label>
          <div class="modal-footer" style="padding:12px 0 0;">
            <button type="button" class="btn btn-outline btn-sm" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Record Transaction</button>
          </div>
        </form>
      `);
      document.getElementById('rec-pay-form').onsubmit = async e => {
        e.preventDefault();
        try {
          const res = await api('/api/admin/payments', {
            method: 'POST',
            body: JSON.stringify({
              member_id: Number(document.getElementById('rp-member').value),
              plan_id: Number(document.getElementById('rp-plan').value),
              coupon_code: document.getElementById('rp-coupon').value.trim(),
              payment_method: document.getElementById('rp-method').value,
              mark_pending: document.getElementById('rp-pending').checked
            })
          });
          toast(res.message, 'success');
          closeModal();
          fetchPayments();
        } catch (err) { toast(err.message, 'error'); }
      };
    };

    document.getElementById('pay-search').oninput = fetchPayments;
    document.getElementById('pay-status-filter').onchange = fetchPayments;
    await fetchPayments();
  }

  // Sidebar & Logout wiring
  document.querySelectorAll('.sidebar-item[data-section]').forEach(btn => {
    btn.onclick = () => navigate(btn.dataset.section);
  });

  document.getElementById('admin-logout-btn').onclick = async () => {
    await api('/api/auth/logout', { method: 'POST' });
    toast('Logged out of Admin Panel.', 'success');
    setTimeout(() => { window.location.href = '/login'; }, 400);
  };

  init();
})();
