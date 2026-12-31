import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Power } from 'lucide-react';
import { api, formatCurrency, formatDate } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';

export function AdminPlansTab() {
  const toast = useToast();
  const [plans, setPlans] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/admin/plans');
      setPlans(res.plans || []);
    } catch (err) {
      toast.error(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openModal = (p = null) => {
    setEditing(p);
    setForm(
      p
        ? { ...p, facilitiesText: (p.facilities || []).join('\n') }
        : {
            name: '',
            tagline: '',
            monthly_price: '',
            duration_days: 30,
            duration_label: '1 Month',
            facilitiesText: '',
            personal_training: 'Optional Add-on',
            gym_access: '24/7 Access',
            is_featured: false,
            is_active: true
          }
    );
    setOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      monthly_price: Number(form.monthly_price),
      duration_days: Number(form.duration_days),
      facilities: form.facilitiesText.split('\n').map((s) => s.trim()).filter(Boolean)
    };
    try {
      const res = editing
        ? await api.put(`/api/admin/plans/${editing.id}`, payload)
        : await api.post('/api/admin/plans', payload);
      toast.success(res.message);
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete plan "${p.name}"?`)) return;
    try {
      const res = await api.del(`/api/admin/plans/${p.id}`);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggle = async (p) => {
    try {
      const res = await api.patch(`/api/admin/plans/${p.id}/toggle`, {});
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button onClick={() => openModal(null)} className="inline-flex items-center gap-2 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] px-5 py-3 cursor-pointer">
          <Plus className="w-4 h-4" /> Create Plan
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-white/10">
        {plans.map((p) => (
          <div key={p.id} className="bg-[#111111] p-6 border-b md:border-b-0 border-r border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[0.65rem] uppercase tracking-[0.18em] text-[#858585]">{p.duration_label}</span>
                <StatusBadge status={p.is_active ? 'active' : 'inactive'} />
              </div>
              <h3 className="font-display font-bold uppercase text-2xl">{p.name}</h3>
              <p className="font-display font-extrabold text-4xl mt-2 tabular-nums text-[#FF5A1F]">
                {formatCurrency(p.monthly_price)}
              </p>
              <p className="text-xs text-[#858585] mt-2">{p.duration_days} days &bull; {p.tagline}</p>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-end gap-1.5">
              <button onClick={() => toggle(p)} className="p-2 border border-white/10 text-[#A0A0A0] hover:text-[#F5F5F5] cursor-pointer" title="Toggle Active">
                <Power className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => openModal(p)} className="p-2 border border-white/10 text-[#A0A0A0] hover:text-[#FF5A1F] cursor-pointer" title="Edit">
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => handleDelete(p)} className="p-2 border border-white/10 text-[#A0A0A0] hover:text-red-400 cursor-pointer" title="Delete">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Plan' : 'Create Membership Plan'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Plan Name *</label>
              <input required className="forge-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Price (₹) *</label>
              <input required type="number" step="0.01" className="forge-input" value={form.monthly_price || ''} onChange={(e) => setForm({ ...form, monthly_price: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Duration (Days) *</label>
              <input required type="number" className="forge-input" value={form.duration_days || 30} onChange={(e) => setForm({ ...form, duration_days: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Duration Label *</label>
              <input required className="forge-input" placeholder="e.g. 3 Months" value={form.duration_label || ''} onChange={(e) => setForm({ ...form, duration_label: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="forge-label">Tagline</label>
            <input className="forge-input" value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Gym Access</label>
              <input className="forge-input" value={form.gym_access || ''} onChange={(e) => setForm({ ...form, gym_access: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Personal Training</label>
              <input className="forge-input" value={form.personal_training || ''} onChange={(e) => setForm({ ...form, personal_training: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="forge-label">Features (one per line)</label>
            <textarea rows={4} className="forge-input" value={form.facilitiesText || ''} onChange={(e) => setForm({ ...form, facilitiesText: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#C8C8C8]">
            <input type="checkbox" checked={Boolean(form.is_featured)} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
            Highlight as featured plan
          </label>
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className="px-5 py-2.5 border border-white/20 text-xs uppercase text-[#A0A0A0] cursor-pointer">Cancel</button>
            <button type="submit" className="px-6 py-2.5 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase cursor-pointer">Save Plan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminCouponsTab() {
  const toast = useToast();
  const [coupons, setCoupons] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/admin/coupons');
      setCoupons(res.coupons || []);
    } catch (err) {
      toast.error(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openModal = (c = null) => {
    setEditing(c);
    setForm(
      c
        ? { ...c, expiry_date: String(c.expiry_date).slice(0, 10) }
        : {
            code: '',
            description: '',
            discount_type: 'percentage',
            discount_value: 15,
            min_purchase_amount: 2000,
            max_usage_limit: 100,
            expiry_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
            is_active: true,
            is_public: true
          }
    );
    setOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = editing
        ? await api.put(`/api/admin/coupons/${editing.id}`, form)
        : await api.post('/api/admin/coupons', form);
      toast.success(res.message);
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggle = async (c) => {
    try {
      const res = await api.patch(`/api/admin/coupons/${c.id}/toggle`, {});
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    try {
      const res = await api.del(`/api/admin/coupons/${c.id}`);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button onClick={() => openModal(null)} className="inline-flex items-center gap-2 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] px-5 py-3 cursor-pointer">
          <Plus className="w-4 h-4" /> Create Coupon
        </button>
      </div>

      <div className="bg-[#111111] border border-white/10 overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[700px]">
          <thead className="border-b border-white/10 text-[0.62rem] uppercase tracking-[0.16em] text-[#858585]">
            <tr>
              <th className="py-4 px-5">Code</th>
              <th className="py-4 px-5">Discount</th>
              <th className="py-4 px-5">Min Purchase</th>
              <th className="py-4 px-5">Usage</th>
              <th className="py-4 px-5">Expiry</th>
              <th className="py-4 px-5">Status</th>
              <th className="py-4 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-[#161616]">
                <td className="py-4 px-5">
                  <span className="font-mono font-bold text-sm text-[#F5F5F5] block">{c.code}</span>
                  <span className="text-[#777]">{c.description}</span>
                </td>
                <td className="py-4 px-5 font-semibold text-[#FF5A1F]">
                  {c.discount_type === 'percentage' ? `${c.discount_value}%` : formatCurrency(c.discount_value)}
                </td>
                <td className="py-4 px-5 tabular-nums">{formatCurrency(c.min_purchase_amount)}</td>
                <td className="py-4 px-5 tabular-nums">{c.usage_count} / {c.max_usage_limit || '∞'}</td>
                <td className="py-4 px-5">{formatDate(c.expiry_date)}</td>
                <td className="py-4 px-5"><StatusBadge status={c.is_active ? 'active' : 'inactive'} /></td>
                <td className="py-4 px-5 text-right">
                  <div className="inline-flex gap-1.5">
                    <button onClick={() => toggle(c)} className="p-2 border border-white/10 text-[#A0A0A0] hover:text-[#F5F5F5] cursor-pointer" title="Toggle">
                      <Power className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => openModal(c)} className="p-2 border border-white/10 text-[#A0A0A0] hover:text-[#FF5A1F] cursor-pointer">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(c)} className="p-2 border border-white/10 text-[#A0A0A0] hover:text-red-400 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Coupon' : 'Create Coupon'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Coupon Code *</label>
              <input required className="forge-input uppercase" value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
            </div>
            <div>
              <label className="forge-label">Expiry Date *</label>
              <input required type="date" className="forge-input" value={form.expiry_date || ''} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="forge-label">Description</label>
            <input className="forge-input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Discount Type</label>
              <select className="forge-input" value={form.discount_type || 'percentage'} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="forge-label">Discount Value *</label>
              <input required type="number" step="0.01" className="forge-input" value={form.discount_value || ''} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Min Purchase (₹)</label>
              <input type="number" step="0.01" className="forge-input" value={form.min_purchase_amount ?? 0} onChange={(e) => setForm({ ...form, min_purchase_amount: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Usage Limit</label>
              <input type="number" className="forge-input" value={form.max_usage_limit || ''} onChange={(e) => setForm({ ...form, max_usage_limit: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-6 text-xs text-[#C8C8C8]">
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.is_public)} onChange={(e) => setForm({ ...form, is_public: e.target.checked })} /> Publicly Visible</label>
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className="px-5 py-2.5 border border-white/20 text-xs uppercase text-[#A0A0A0] cursor-pointer">Cancel</button>
            <button type="submit" className="px-6 py-2.5 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase cursor-pointer">Save Coupon</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
