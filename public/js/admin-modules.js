/* ============================================================================
   IRONFORGE FITNESS — Admin Secondary Modules
   (Coupons, Trainers, Programs, Attendance, Enquiries, Reports, Settings)
   ============================================================================ */

window.AdminModules = (() => {
  const { api, toast, confirmDialog, escapeHtml, formatCurrency, formatDate } = IronForge;

  function renderChart(canvasId, config, chartRegistry) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof Chart === 'undefined') return;
    if (chartRegistry[canvasId]) {
      chartRegistry[canvasId].destroy();
    }
    chartRegistry[canvasId] = new Chart(canvas, config);
  }

  // ==========================================================================
  // COUPONS MANAGEMENT
  // ==========================================================================
  async function loadCoupons(content, openModal, closeModal) {
    const { coupons } = await api('/api/admin/coupons');
    content.innerHTML = `
      <div class="toolbar">
        <div>
          <h2 style="font-family:var(--font-display);font-size:1.9rem;">COUPONS &amp; <span style="color:var(--accent-orange);">DISCOUNTS</span></h2>
          <p style="color:var(--text-secondary);font-size:0.88rem;">Create promotional codes with percentage or fixed discounts, usage limits, and expiry rules.</p>
        </div>
        <button class="btn btn-primary" id="add-coupon-btn"><i class="fa-solid fa-plus"></i> Create Coupon</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>Min Purchase</th>
              <th>Usage</th>
              <th>Expiry Date</th>
              <th>Visibility</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${coupons.map(c => `
              <tr>
                <td><strong style="font-family:var(--font-mono);color:var(--accent-lime);">${escapeHtml(c.code)}</strong><div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(c.description || '')}</div></td>
                <td style="font-weight:700;color:var(--text-primary);">${c.discount_type === 'percentage' ? Number(c.discount_value) + '%' : formatCurrency(c.discount_value)}</td>
                <td>${formatCurrency(c.min_purchase_amount)}</td>
                <td>${c.usage_count} / ${c.max_usage_limit || '&infin;'}</td>
                <td>${formatDate(c.expiry_date)}</td>
                <td>${c.is_public ? '<span class="badge badge-info">Public</span>' : '<span class="badge badge-muted">Private</span>'}</td>
                <td><span class="badge ${c.is_active ? 'badge-active' : 'badge-inactive'}">${c.is_active ? 'Enabled' : 'Disabled'}</span></td>
                <td>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-outline btn-sm edit-coupon" data-id="${c.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn btn-outline btn-sm toggle-coupon" data-id="${c.id}" title="Toggle Enable/Disable"><i class="fa-solid fa-power-off"></i></button>
                    <button class="btn btn-danger btn-sm del-coupon" data-id="${c.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    function openCouponForm(coupon = null) {
      const isEdit = Boolean(coupon);
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? 'EDIT COUPON' : 'CREATE COUPON'}</h3>
          <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form id="coupon-form" class="modal-body">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Coupon Code *</label>
              <input type="text" id="cp-code" class="form-control" value="${escapeHtml(coupon ? coupon.code : '')}" style="text-transform:uppercase;font-family:var(--font-mono);" required />
            </div>
            <div class="form-group">
              <label class="form-label">Discount Type *</label>
              <select id="cp-type" class="form-select">
                <option value="percentage" ${!coupon || coupon.discount_type === 'percentage' ? 'selected' : ''}>Percentage (%)</option>
                <option value="fixed" ${coupon && coupon.discount_type === 'fixed' ? 'selected' : ''}>Fixed Amount ($)</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Discount Value *</label>
              <input type="number" step="0.01" id="cp-val" class="form-control" value="${coupon ? coupon.discount_value : '20'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Min Purchase ($)</label>
              <input type="number" step="0.01" id="cp-min" class="form-control" value="${coupon ? coupon.min_purchase_amount : '0'}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Max Usage Limit (blank = unlimited)</label>
              <input type="number" id="cp-limit" class="form-control" value="${coupon && coupon.max_usage_limit ? coupon.max_usage_limit : ''}" />
            </div>
            <div class="form-group">
              <label class="form-label">Expiry Date *</label>
              <input type="date" id="cp-exp" class="form-control" value="${coupon ? String(coupon.expiry_date).slice(0, 10) : ''}" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Description</label>
            <input type="text" id="cp-desc" class="form-control" value="${escapeHtml(coupon ? coupon.description : '')}" placeholder="e.g. 20% OFF Annual & Monthly Upgrades" />
          </div>
          <div class="form-row">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input type="checkbox" id="cp-active" ${!coupon || coupon.is_active ? 'checked' : ''} /> Active / Enabled
            </label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input type="checkbox" id="cp-public" ${!coupon || coupon.is_public ? 'checked' : ''} /> Show on Public Website
            </label>
          </div>
          <div class="modal-footer" style="padding:18px 0 0;margin-top:16px;">
            <button type="button" class="btn btn-outline btn-sm" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${isEdit ? 'Save Changes' : 'Create Coupon'}</button>
          </div>
        </form>
      `);

      document.getElementById('coupon-form').onsubmit = async e => {
        e.preventDefault();
        const payload = {
          code: document.getElementById('cp-code').value.trim().toUpperCase(),
          discount_type: document.getElementById('cp-type').value,
          discount_value: Number(document.getElementById('cp-val').value),
          min_purchase_amount: Number(document.getElementById('cp-min').value || 0),
          max_usage_limit: document.getElementById('cp-limit').value ? Number(document.getElementById('cp-limit').value) : null,
          expiry_date: document.getElementById('cp-exp').value,
          description: document.getElementById('cp-desc').value.trim(),
          is_active: document.getElementById('cp-active').checked,
          is_public: document.getElementById('cp-public').checked
        };
        try {
          if (isEdit) {
            await api(`/api/admin/coupons/${coupon.id}`, { method: 'PUT', body: JSON.stringify(payload) });
            toast('Coupon updated.', 'success');
          } else {
            await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(payload) });
            toast('Coupon created.', 'success');
          }
          closeModal();
          loadCoupons(content, openModal, closeModal);
        } catch (err) {
          toast(err.message, 'error');
        }
      };
    }

    document.getElementById('add-coupon-btn').onclick = () => openCouponForm();
    content.querySelectorAll('.edit-coupon').forEach(btn => {
      btn.onclick = () => openCouponForm(coupons.find(c => c.id === Number(btn.dataset.id)));
    });
    content.querySelectorAll('.toggle-coupon').forEach(btn => {
      btn.onclick = async () => {
        try {
          const res = await api(`/api/admin/coupons/${btn.dataset.id}/toggle`, { method: 'PATCH' });
          toast(res.message, 'success');
          loadCoupons(content, openModal, closeModal);
        } catch (err) { toast(err.message, 'error'); }
      };
    });
    content.querySelectorAll('.del-coupon').forEach(btn => {
      btn.onclick = async () => {
        const ok = await confirmDialog({ title: 'Delete Coupon', message: 'Permanently remove this coupon?', confirmText: 'Delete', danger: true });
        if (!ok) return;
        try {
          await api(`/api/admin/coupons/${btn.dataset.id}`, { method: 'DELETE' });
          toast('Coupon deleted.', 'success');
          loadCoupons(content, openModal, closeModal);
        } catch (err) { toast(err.message, 'error'); }
      };
    });
  }

  // ==========================================================================
  // TRAINERS MANAGEMENT
  // ==========================================================================
  async function loadTrainers(content, openModal, closeModal) {
    const [{ trainers }, { members }] = await Promise.all([
      api('/api/admin/trainers'),
      api('/api/admin/members?limit=100')
    ]);

    content.innerHTML = `
      <div class="toolbar">
        <div>
          <h2 style="font-family:var(--font-display);font-size:1.9rem;">TRAINER <span style="color:var(--accent-orange);">ROSTER</span></h2>
          <p style="color:var(--text-secondary);font-size:0.88rem;">Manage coaches, specializations, and member assignments.</p>
        </div>
        <div style="display:flex;gap:10px;">
          <button class="btn btn-outline" id="assign-trainer-modal-btn"><i class="fa-solid fa-link"></i> Assign to Member</button>
          <button class="btn btn-primary" id="add-trainer-btn"><i class="fa-solid fa-plus"></i> Add Trainer</button>
        </div>
      </div>

      <div class="grid-3">
        ${trainers.map(t => `
          <div class="glass-card trainer-card">
            <div class="trainer-img-wrap" style="height:220px;">
              <img src="${escapeHtml(t.photo_url || '/images/trainer-marcus.jpg')}" alt="${escapeHtml(t.full_name)}" />
              <span class="trainer-exp-badge">${t.experience_years} YRS &bull; ${t.assigned_members_count || 0} MEMBERS</span>
            </div>
            <div class="trainer-body">
              <div class="trainer-spec">${escapeHtml(t.specialization)}</div>
              <h3 class="trainer-name">${escapeHtml(t.full_name)}</h3>
              <p class="trainer-bio">${escapeHtml(t.bio || '')}</p>
              <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:14px;">
                <div>${escapeHtml(t.email)}</div>
                <div>${escapeHtml(t.phone || '')}</div>
              </div>
              <div style="display:flex;gap:8px;">
                <button class="btn btn-outline btn-sm edit-trainer" data-id="${t.id}" style="flex:1;"><i class="fa-solid fa-pen"></i> Edit</button>
                <button class="btn btn-danger btn-sm del-trainer" data-id="${t.id}"><i class="fa-solid fa-trash"></i></button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    function openTrainerForm(trainer = null) {
      const isEdit = Boolean(trainer);
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? 'EDIT TRAINER' : 'ADD TRAINER'}</h3>
          <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form id="trainer-form" class="modal-body">
          <div class="form-row">
            <div class="form-group"><label class="form-label">Full Name *</label><input id="tr-name" class="form-control" value="${escapeHtml(trainer ? trainer.full_name : '')}" required /></div>
            <div class="form-group"><label class="form-label">Email *</label><input type="email" id="tr-email" class="form-control" value="${escapeHtml(trainer ? trainer.email : '')}" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Specialization *</label><input id="tr-spec" class="form-control" value="${escapeHtml(trainer ? trainer.specialization : '')}" placeholder="e.g. Strength & Conditioning" required /></div>
            <div class="form-group"><label class="form-label">Experience (Years)</label><input type="number" id="tr-exp" class="form-control" value="${trainer ? trainer.experience_years : 5}" /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Phone</label><input id="tr-phone" class="form-control" value="${escapeHtml(trainer ? trainer.phone : '')}" /></div>
            <div class="form-group"><label class="form-label">Availability</label><input id="tr-avail" class="form-control" value="${escapeHtml(trainer ? trainer.availability : 'Mon - Sat, 6:00 AM - 8:00 PM')}" /></div>
          </div>
          <div class="form-group"><label class="form-label">Certifications</label><input id="tr-cert" class="form-control" value="${escapeHtml(trainer ? trainer.certifications : '')}" /></div>
          <div class="form-group"><label class="form-label">Photo URL</label><input id="tr-photo" class="form-control" value="${escapeHtml(trainer ? trainer.photo_url : '/images/trainer-marcus.jpg')}" /></div>
          <div class="form-group"><label class="form-label">Bio</label><textarea id="tr-bio" class="form-control" rows="3">${escapeHtml(trainer ? trainer.bio : '')}</textarea></div>
          <div class="modal-footer" style="padding:12px 0 0;">
            <button type="button" class="btn btn-outline btn-sm" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${isEdit ? 'Save Trainer' : 'Add Trainer'}</button>
          </div>
        </form>
      `);

      document.getElementById('trainer-form').onsubmit = async e => {
        e.preventDefault();
        const payload = {
          full_name: document.getElementById('tr-name').value.trim(),
          email: document.getElementById('tr-email').value.trim(),
          specialization: document.getElementById('tr-spec').value.trim(),
          experience_years: Number(document.getElementById('tr-exp').value || 1),
          phone: document.getElementById('tr-phone').value.trim(),
          availability: document.getElementById('tr-avail').value.trim(),
          certifications: document.getElementById('tr-cert').value.trim(),
          photo_url: document.getElementById('tr-photo').value.trim(),
          bio: document.getElementById('tr-bio').value.trim()
        };
        try {
          if (isEdit) await api(`/api/admin/trainers/${trainer.id}`, { method: 'PUT', body: JSON.stringify(payload) });
          else await api('/api/admin/trainers', { method: 'POST', body: JSON.stringify(payload) });
          toast('Trainer saved.', 'success');
          closeModal();
          loadTrainers(content, openModal, closeModal);
        } catch (err) { toast(err.message, 'error'); }
      };
    }

    document.getElementById('add-trainer-btn').onclick = () => openTrainerForm();
    document.getElementById('assign-trainer-modal-btn').onclick = () => {
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">ASSIGN TRAINER TO MEMBER</h3>
          <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form id="assign-tr-form" class="modal-body">
          <div class="form-group">
            <label class="form-label">Select Member</label>
            <select id="at-member" class="form-select" required>
              ${members.map(m => `<option value="${m.id}">${escapeHtml(m.full_name)} (${escapeHtml(m.member_code)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Select Trainer</label>
            <select id="at-trainer" class="form-select">
              <option value="">Unassign Trainer</option>
              ${trainers.map(t => `<option value="${t.id}">${escapeHtml(t.full_name)} — ${escapeHtml(t.specialization)}</option>`).join('')}
            </select>
          </div>
          <div class="modal-footer" style="padding:12px 0 0;">
            <button type="button" class="btn btn-outline btn-sm" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Assign Trainer</button>
          </div>
        </form>
      `);
      document.getElementById('assign-tr-form').onsubmit = async e => {
        e.preventDefault();
        try {
          const mId = document.getElementById('at-member').value;
          const tId = document.getElementById('at-trainer').value;
          await api(`/api/admin/members/${mId}/assign-trainer`, {
            method: 'POST',
            body: JSON.stringify({ trainer_id: tId || null })
          });
          toast('Trainer assigned successfully.', 'success');
          closeModal();
          loadTrainers(content, openModal, closeModal);
        } catch (err) { toast(err.message, 'error'); }
      };
    };

    content.querySelectorAll('.edit-trainer').forEach(btn => {
      btn.onclick = () => openTrainerForm(trainers.find(t => t.id === Number(btn.dataset.id)));
    });
    content.querySelectorAll('.del-trainer').forEach(btn => {
      btn.onclick = async () => {
        const ok = await confirmDialog({ title: 'Delete Trainer', message: 'Remove this trainer from roster?', confirmText: 'Delete', danger: true });
        if (!ok) return;
        try {
          await api(`/api/admin/trainers/${btn.dataset.id}`, { method: 'DELETE' });
          toast('Trainer deleted.', 'success');
          loadTrainers(content, openModal, closeModal);
        } catch (err) { toast(err.message, 'error'); }
      };
    });
  }

  // ==========================================================================
  // WORKOUT PROGRAMS
  // ==========================================================================
  async function loadPrograms(content, openModal, closeModal) {
    const [{ programs }, { trainers }] = await Promise.all([
      api('/api/admin/programs'),
      api('/api/admin/trainers')
    ]);

    content.innerHTML = `
      <div class="toolbar">
        <div>
          <h2 style="font-family:var(--font-display);font-size:1.9rem;">WORKOUT <span style="color:var(--accent-orange);">PROGRAMS</span></h2>
          <p style="color:var(--text-secondary);font-size:0.88rem;">Manage scheduled classes and specialized training blocks.</p>
        </div>
        <button class="btn btn-primary" id="add-prog-btn"><i class="fa-solid fa-plus"></i> Add Program</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Program Title</th><th>Category</th><th>Difficulty</th><th>Schedule</th><th>Coach</th><th>Capacity</th><th>Actions</th></tr></thead>
          <tbody>
            ${programs.map(p => `
              <tr>
                <td><strong style="color:var(--text-primary);">${escapeHtml(p.title)}</strong></td>
                <td>${escapeHtml(p.category)}</td>
                <td><span class="badge badge-info">${escapeHtml(p.difficulty)}</span></td>
                <td>${escapeHtml(p.schedule_days)} &bull; ${escapeHtml(p.schedule_time)} (${p.duration_minutes}m)</td>
                <td>${escapeHtml(p.trainer_name || 'Unassigned')}</td>
                <td>${p.max_capacity}</td>
                <td>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-outline btn-sm edit-prog" data-id="${p.id}"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn btn-danger btn-sm del-prog" data-id="${p.id}"><i class="fa-solid fa-trash"></i></button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    function openProgForm(prog = null) {
      const isEdit = Boolean(prog);
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">${isEdit ? 'EDIT PROGRAM' : 'NEW WORKOUT PROGRAM'}</h3>
          <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form id="prog-form" class="modal-body">
          <div class="form-row">
            <div class="form-group"><label class="form-label">Title *</label><input id="pg-title" class="form-control" value="${escapeHtml(prog ? prog.title : '')}" required /></div>
            <div class="form-group"><label class="form-label">Category *</label><input id="pg-cat" class="form-control" value="${escapeHtml(prog ? prog.category : '')}" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Difficulty</label>
              <select id="pg-diff" class="form-select">
                ${['Beginner', 'Intermediate', 'Advanced', 'All Levels'].map(d => `<option value="${d}" ${prog && prog.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
              </select>
            </div>
            <div class="form-group"><label class="form-label">Duration (Min)</label><input type="number" id="pg-dur" class="form-control" value="${prog ? prog.duration_minutes : 60}" /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Schedule Days *</label><input id="pg-days" class="form-control" value="${escapeHtml(prog ? prog.schedule_days : 'Mon / Wed / Fri')}" required /></div>
            <div class="form-group"><label class="form-label">Schedule Time *</label><input id="pg-time" class="form-control" value="${escapeHtml(prog ? prog.schedule_time : '6:00 PM')}" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Trainer</label>
              <select id="pg-trainer" class="form-select">
                <option value="">None</option>
                ${trainers.map(t => `<option value="${t.id}" ${prog && Number(prog.trainer_id) === Number(t.id) ? 'selected' : ''}>${escapeHtml(t.full_name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group"><label class="form-label">Max Capacity</label><input type="number" id="pg-cap" class="form-control" value="${prog ? prog.max_capacity : 20}" /></div>
          </div>
          <div class="form-group"><label class="form-label">Description</label><textarea id="pg-desc" class="form-control" rows="3">${escapeHtml(prog ? prog.description : '')}</textarea></div>
          <div class="modal-footer" style="padding:12px 0 0;">
            <button type="button" class="btn btn-outline btn-sm" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save Program</button>
          </div>
        </form>
      `);
      document.getElementById('prog-form').onsubmit = async e => {
        e.preventDefault();
        const payload = {
          title: document.getElementById('pg-title').value.trim(),
          category: document.getElementById('pg-cat').value.trim(),
          difficulty: document.getElementById('pg-diff').value,
          duration_minutes: Number(document.getElementById('pg-dur').value || 60),
          schedule_days: document.getElementById('pg-days').value.trim(),
          schedule_time: document.getElementById('pg-time').value.trim(),
          trainer_id: document.getElementById('pg-trainer').value || null,
          max_capacity: Number(document.getElementById('pg-cap').value || 20),
          description: document.getElementById('pg-desc').value.trim()
        };
        try {
          if (isEdit) await api(`/api/admin/programs/${prog.id}`, { method: 'PUT', body: JSON.stringify(payload) });
          else await api('/api/admin/programs', { method: 'POST', body: JSON.stringify(payload) });
          toast('Program saved.', 'success');
          closeModal();
          loadPrograms(content, openModal, closeModal);
        } catch (err) { toast(err.message, 'error'); }
      };
    }

    document.getElementById('add-prog-btn').onclick = () => openProgForm();
    content.querySelectorAll('.edit-prog').forEach(b => {
      b.onclick = () => openProgForm(programs.find(p => p.id === Number(b.dataset.id)));
    });
    content.querySelectorAll('.del-prog').forEach(b => {
      b.onclick = async () => {
        const ok = await confirmDialog({ title: 'Delete Program', message: 'Delete this workout program?', confirmText: 'Delete', danger: true });
        if (!ok) return;
        await api(`/api/admin/programs/${b.dataset.id}`, { method: 'DELETE' });
        toast('Program deleted.', 'success');
        loadPrograms(content, openModal, closeModal);
      };
    });
  }

  // ==========================================================================
  // ATTENDANCE MANAGEMENT
  // ==========================================================================
  async function loadAttendance(content, openModal, _closeModal) {
    const today = new Date().toISOString().slice(0, 10);
    const { members } = await api('/api/admin/members?limit=100');

    content.innerHTML = `
      <div class="toolbar">
        <div>
          <h2 style="font-family:var(--font-display);font-size:1.9rem;">ATTENDANCE <span style="color:var(--accent-orange);">CONTROL</span></h2>
          <p style="color:var(--text-secondary);font-size:0.88rem;">Log daily check-ins, check-outs, search logs, and generate attendance reports.</p>
        </div>
        <button class="btn btn-outline" id="att-report-btn"><i class="fa-solid fa-file-export"></i> Attendance Report</button>
      </div>

      <!-- Quick Check-In Bar -->
      <div class="glass-card" style="margin-bottom:22px;padding:20px;">
        <form id="att-checkin-form" style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;">
          <div style="flex:2;min-width:220px;">
            <label class="form-label">Select Member to Check In</label>
            <select id="att-member-select" class="form-select" required>
              ${members.map(m => `<option value="${m.id}">${escapeHtml(m.full_name)} (${escapeHtml(m.member_code)}) — ${m.status.toUpperCase()}</option>`).join('')}
            </select>
          </div>
          <div style="flex:2;min-width:200px;">
            <label class="form-label">Session Notes</label>
            <input type="text" id="att-note" class="form-control" placeholder="e.g. Morning Strength / Front Gate" />
          </div>
          <button type="submit" class="btn btn-primary"><i class="fa-solid fa-right-to-bracket"></i> Check In Member</button>
        </form>
      </div>

      <!-- Filter Bar -->
      <div class="toolbar">
        <div class="toolbar-filters">
          <input type="date" id="att-filter-date" class="form-control" style="width:auto;" value="${today}" />
          <button type="button" id="att-show-all" class="btn btn-outline btn-sm">All Dates</button>
          <input type="text" id="att-search" class="form-control" style="width:240px;" placeholder="Search member or code..." />
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Member</th><th>Code</th><th>Date</th><th>Check-In</th><th>Check-Out</th><th>Notes</th><th>Actions</th></tr></thead>
          <tbody id="att-tbody"></tbody>
        </table>
      </div>
    `;

    async function fetchAndRenderAttendance() {
      const d = document.getElementById('att-filter-date').value;
      const q = document.getElementById('att-search').value.trim();
      const params = new URLSearchParams();
      if (d) params.set('date', d);
      if (q) params.set('search', q);
      const { attendance } = await api('/api/admin/attendance?' + params.toString());
      const tbody = document.getElementById('att-tbody');
      if (!attendance.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;">No attendance records found for this filter.</td></tr>';
        return;
      }
      tbody.innerHTML = attendance.map(a => `
        <tr>
          <td><strong style="color:var(--text-primary);">${escapeHtml(a.member_name)}</strong></td>
          <td style="font-family:var(--font-mono);">${escapeHtml(a.member_code)}</td>
          <td>${formatDate(a.attendance_date)}</td>
          <td style="font-family:var(--font-mono);color:var(--accent-lime);">${escapeHtml(String(a.check_in_time).slice(11, 19))}</td>
          <td style="font-family:var(--font-mono);">${a.check_out_time ? escapeHtml(String(a.check_out_time).slice(11, 19)) : '<span class="badge badge-warning">In Gym</span>'}</td>
          <td>${escapeHtml(a.notes || '—')}</td>
          <td>
            <div style="display:flex;gap:6px;">
              ${!a.check_out_time ? `<button class="btn btn-lime btn-sm att-checkout" data-id="${a.id}">Check Out</button>` : ''}
              <button class="btn btn-danger btn-sm att-del" data-id="${a.id}"><i class="fa-solid fa-trash"></i></button>
            </div>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.att-checkout').forEach(b => {
        b.onclick = async () => {
          await api(`/api/admin/attendance/${b.dataset.id}/check-out`, { method: 'PATCH' });
          toast('Check-out recorded.', 'success');
          fetchAndRenderAttendance();
        };
      });
      tbody.querySelectorAll('.att-del').forEach(b => {
        b.onclick = async () => {
          await api(`/api/admin/attendance/${b.dataset.id}`, { method: 'DELETE' });
          toast('Record deleted.', 'success');
          fetchAndRenderAttendance();
        };
      });
    }

    document.getElementById('att-checkin-form').onsubmit = async e => {
      e.preventDefault();
      try {
        await api('/api/admin/attendance/check-in', {
          method: 'POST',
          body: JSON.stringify({
            member_id: Number(document.getElementById('att-member-select').value),
            notes: document.getElementById('att-note').value.trim()
          })
        });
        toast('Member checked in!', 'success');
        document.getElementById('att-note').value = '';
        document.getElementById('att-filter-date').value = today;
        fetchAndRenderAttendance();
      } catch (err) { toast(err.message, 'error'); }
    };

    document.getElementById('att-filter-date').onchange = fetchAndRenderAttendance;
    document.getElementById('att-search').oninput = fetchAndRenderAttendance;
    document.getElementById('att-show-all').onclick = () => {
      document.getElementById('att-filter-date').value = '';
      fetchAndRenderAttendance();
    };

    document.getElementById('att-report-btn').onclick = async () => {
      const rep = await api('/api/admin/attendance/report');
      openModal(`
        <div class="modal-header">
          <h3 class="modal-title">ATTENDANCE REPORT (30 DAYS)</h3>
          <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body">
          <div class="kpi-grid" style="grid-template-columns:1fr 1fr;margin-bottom:18px;">
            <div class="kpi-card"><div class="kpi-top">Total Visits</div><div class="kpi-value">${rep.totalVisits}</div></div>
            <div class="kpi-card"><div class="kpi-top">Unique Members</div><div class="kpi-value" style="color:var(--accent-lime);">${rep.uniqueMembers}</div></div>
          </div>
          <h4 style="margin-bottom:10px;">Top Attending Members</h4>
          <div class="table-wrap" style="margin-bottom:16px;">
            <table class="data-table">
              <thead><tr><th>Member</th><th>Code</th><th>Total Visits</th></tr></thead>
              <tbody>
                ${rep.topMembers.map(m => `<tr><td>${escapeHtml(m.member_name)}</td><td>${escapeHtml(m.member_code)}</td><td><strong>${m.visits}</strong></td></tr>`).join('')}
              </tbody>
            </table>
          </div>
          <button class="btn btn-primary btn-sm" id="export-att-csv"><i class="fa-solid fa-download"></i> Export CSV</button>
        </div>
      `, true);

      document.getElementById('export-att-csv').onclick = () => {
        const csv = ['Member,Code,Date,CheckIn,CheckOut,Notes']
          .concat(rep.records.map(r => `"${r.member_name}","${r.member_code}","${r.attendance_date}","${r.check_in_time}","${r.check_out_time || ''}","${(r.notes || '').replace(/"/g, '""')}"`))
          .join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `ironforge-attendance-${today}.csv`;
        a.click();
      };
    };

    fetchAndRenderAttendance();
  }

  // ==========================================================================
  // ENQUIRIES MANAGEMENT
  // ==========================================================================
  async function loadEnquiries(content, openModal, closeModal) {
    const { enquiries } = await api('/api/admin/enquiries');
    content.innerHTML = `
      <div class="toolbar">
        <div>
          <h2 style="font-family:var(--font-display);font-size:1.9rem;">CONTACT <span style="color:var(--accent-orange);">ENQUIRIES</span></h2>
          <p style="color:var(--text-secondary);font-size:0.88rem;">Review incoming leads and update follow-up status.</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Sender</th><th>Subject</th><th>Message</th><th>Status</th><th>Received</th><th>Actions</th></tr></thead>
          <tbody>
            ${enquiries.map(e => `
              <tr>
                <td><strong style="color:var(--text-primary);">${escapeHtml(e.full_name)}</strong><div style="font-size:0.8rem;">${escapeHtml(e.email)} &bull; ${escapeHtml(e.phone || '')}</div></td>
                <td>${escapeHtml(e.subject)}</td>
                <td style="max-width:260px;">${escapeHtml(e.message)}</td>
                <td><span class="badge badge-${e.status}">${escapeHtml(e.status)}</span></td>
                <td>${formatDate(e.created_at)}</td>
                <td>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-outline btn-sm edit-enq" data-id="${e.id}"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn btn-danger btn-sm del-enq" data-id="${e.id}"><i class="fa-solid fa-trash"></i></button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    content.querySelectorAll('.edit-enq').forEach(btn => {
      btn.onclick = () => {
        const enq = enquiries.find(x => x.id === Number(btn.dataset.id));
        openModal(`
          <div class="modal-header">
            <h3 class="modal-title">UPDATE ENQUIRY</h3>
            <button class="modal-close" data-close><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="enq-update-form" class="modal-body">
            <p style="margin-bottom:14px;color:var(--text-secondary);"><strong>From:</strong> ${escapeHtml(enq.full_name)} (${escapeHtml(enq.email)})</p>
            <div class="form-group">
              <label class="form-label">Status</label>
              <select id="eu-status" class="form-select">
                <option value="new" ${enq.status === 'new' ? 'selected' : ''}>New</option>
                <option value="contacted" ${enq.status === 'contacted' ? 'selected' : ''}>Contacted</option>
                <option value="resolved" ${enq.status === 'resolved' ? 'selected' : ''}>Resolved</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Admin Follow-up Notes</label>
              <textarea id="eu-notes" class="form-control" rows="3">${escapeHtml(enq.admin_notes || '')}</textarea>
            </div>
            <div class="modal-footer" style="padding:12px 0 0;">
              <button type="button" class="btn btn-outline btn-sm" data-close>Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Update</button>
            </div>
          </form>
        `);
        document.getElementById('enq-update-form').onsubmit = async ev => {
          ev.preventDefault();
          await api(`/api/admin/enquiries/${enq.id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              status: document.getElementById('eu-status').value,
              admin_notes: document.getElementById('eu-notes').value.trim()
            })
          });
          toast('Enquiry updated.', 'success');
          closeModal();
          loadEnquiries(content, openModal, closeModal);
        };
      };
    });

    content.querySelectorAll('.del-enq').forEach(btn => {
      btn.onclick = async () => {
        const ok = await confirmDialog({ title: 'Delete Enquiry', message: 'Delete this enquiry?', confirmText: 'Delete', danger: true });
        if (!ok) return;
        await api(`/api/admin/enquiries/${btn.dataset.id}`, { method: 'DELETE' });
        toast('Enquiry deleted.', 'success');
        loadEnquiries(content, openModal, closeModal);
      };
    });
  }

  // ==========================================================================
  // REPORTS & ANALYTICS
  // ==========================================================================
  async function loadReports(content, chartRegistry) {
    const data = await api('/api/admin/reports');
    const c = data.charts;

    content.innerHTML = `
      <div style="margin-bottom:22px;">
        <h2 style="font-family:var(--font-display);font-size:1.9rem;">REPORTS &amp; <span style="color:var(--accent-orange);">ANALYTICS</span></h2>
        <p style="color:var(--text-secondary);font-size:0.88rem;">Revenue trajectories, membership acquisition, plan popularity, and coupon ROI.</p>
      </div>

      <div class="grid-2" style="margin-bottom:24px;">
        <div class="glass-card"><h3 style="margin-bottom:14px;">Monthly Revenue ($)</h3><canvas id="rep-rev-chart" height="220"></canvas></div>
        <div class="glass-card"><h3 style="margin-bottom:14px;">Membership Growth (New Joins)</h3><canvas id="rep-growth-chart" height="220"></canvas></div>
      </div>

      <div class="grid-2" style="margin-bottom:24px;">
        <div class="glass-card"><h3 style="margin-bottom:14px;">Active vs Expired Members</h3><canvas id="rep-status-chart" height="220"></canvas></div>
        <div class="glass-card"><h3 style="margin-bottom:14px;">Popular Membership Plans</h3><canvas id="rep-plans-chart" height="220"></canvas></div>
      </div>

      <div class="glass-card">
        <h3 style="margin-bottom:14px;">Coupon Usage Statistics</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Coupon Code</th><th>Discount</th><th>Redemptions</th><th>Total Discount Given</th><th>Status</th></tr></thead>
            <tbody>
              ${c.couponStats.map(cs => `
                <tr>
                  <td><code style="color:var(--accent-lime);font-weight:700;">${escapeHtml(cs.code)}</code></td>
                  <td>${cs.discount_type === 'percentage' ? Number(cs.discount_value) + '%' : formatCurrency(cs.discount_value)}</td>
                  <td><strong>${cs.usage_count}</strong></td>
                  <td style="color:var(--accent-orange);">${formatCurrency(cs.total_discounted)}</td>
                  <td><span class="badge ${cs.is_active ? 'badge-active' : 'badge-inactive'}">${cs.is_active ? 'Active' : 'Disabled'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    Chart.defaults.color = '#a1a1b0';
    Chart.defaults.borderColor = 'rgba(255,255,255,0.08)';

    renderChart('rep-rev-chart', {
      type: 'bar',
      data: {
        labels: c.monthlyRevenue.map(b => b.label),
        datasets: [{ label: 'Revenue ($)', data: c.monthlyRevenue.map(b => b.value), backgroundColor: '#ff5a1f', borderRadius: 6 }]
      }
    }, chartRegistry);

    renderChart('rep-growth-chart', {
      type: 'line',
      data: {
        labels: c.membershipGrowth.map(b => b.label),
        datasets: [{ label: 'New Members', data: c.membershipGrowth.map(b => b.value), borderColor: '#b8f500', backgroundColor: 'rgba(184,245,0,0.12)', fill: true, tension: 0.35 }]
      }
    }, chartRegistry);

    renderChart('rep-status-chart', {
      type: 'doughnut',
      data: {
        labels: ['Active', 'Expired', 'Inactive'],
        datasets: [{ data: [c.statusBreakdown.active, c.statusBreakdown.expired, c.statusBreakdown.inactive], backgroundColor: ['#22c55e', '#ef4444', '#6c6c7d'], borderWidth: 0 }]
      }
    }, chartRegistry);

    renderChart('rep-plans-chart', {
      type: 'bar',
      data: {
        labels: c.popularPlans.map(p => p.name),
        datasets: [{ label: 'Enrollments', data: c.popularPlans.map(p => Number(p.total_count)), backgroundColor: ['#38bdf8', '#ff5a1f', '#b8f500'], borderRadius: 6 }]
      }
    }, chartRegistry);
  }

  // ==========================================================================
  // WEBSITE SETTINGS
  // ==========================================================================
  async function loadSettings(content) {
    const { settings } = await api('/api/admin/settings');
    content.innerHTML = `
      <div class="glass-card" style="max-width:840px;">
        <h2 style="font-family:var(--font-display);font-size:1.9rem;margin-bottom:6px;">WEBSITE <span style="color:var(--accent-orange);">SETTINGS</span></h2>
        <p style="color:var(--text-secondary);font-size:0.88rem;margin-bottom:22px;">Changes saved here update the public website branding, hero headline, announcement bar, and contact details live.</p>
        <form id="settings-form">
          <div class="form-row">
            <div class="form-group"><label class="form-label">Gym Brand Name</label><input id="st-name" class="form-control" value="${escapeHtml(settings.gym_name || '')}" /></div>
            <div class="form-group"><label class="form-label">Tagline</label><input id="st-tagline" class="form-control" value="${escapeHtml(settings.tagline || '')}" /></div>
          </div>
          <div class="form-group"><label class="form-label">Hero Headline</label><input id="st-hero" class="form-control" value="${escapeHtml(settings.hero_heading || '')}" /></div>
          <div class="form-group"><label class="form-label">Hero Subheading</label><textarea id="st-subhero" class="form-control" rows="2">${escapeHtml(settings.hero_subheading || '')}</textarea></div>
          <div class="form-group"><label class="form-label">Top Announcement Banner</label><input id="st-banner" class="form-control" value="${escapeHtml(settings.announcement_banner || '')}" /></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Contact Email</label><input id="st-email" class="form-control" value="${escapeHtml(settings.contact_email || '')}" /></div>
            <div class="form-group"><label class="form-label">Contact Phone</label><input id="st-phone" class="form-control" value="${escapeHtml(settings.contact_phone || '')}" /></div>
          </div>
          <div class="form-group"><label class="form-label">Address</label><input id="st-addr" class="form-control" value="${escapeHtml(settings.address || '')}" /></div>
          <div class="form-group"><label class="form-label">Opening Hours</label><input id="st-hours" class="form-control" value="${escapeHtml(settings.opening_hours || '')}" /></div>
          <button type="submit" class="btn btn-primary"><i class="fa-solid fa-save"></i> Save Website Settings</button>
        </form>
      </div>
    `;

    document.getElementById('settings-form').onsubmit = async e => {
      e.preventDefault();
      try {
        await api('/api/admin/settings', {
          method: 'PUT',
          body: JSON.stringify({
            gym_name: document.getElementById('st-name').value.trim(),
            tagline: document.getElementById('st-tagline').value.trim(),
            hero_heading: document.getElementById('st-hero').value.trim(),
            hero_subheading: document.getElementById('st-subhero').value.trim(),
            announcement_banner: document.getElementById('st-banner').value.trim(),
            contact_email: document.getElementById('st-email').value.trim(),
            contact_phone: document.getElementById('st-phone').value.trim(),
            address: document.getElementById('st-addr').value.trim(),
            opening_hours: document.getElementById('st-hours').value.trim()
          })
        });
        toast('Website settings saved and live!', 'success');
      } catch (err) { toast(err.message, 'error'); }
    };
  }

  return {
    renderChart,
    loadCoupons,
    loadTrainers,
    loadPrograms,
    loadAttendance,
    loadEnquiries,
    loadReports,
    loadSettings
  };
})();
