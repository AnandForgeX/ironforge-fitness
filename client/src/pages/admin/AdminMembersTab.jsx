import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Eye, Pencil, Trash2 } from 'lucide-react';
import { api, formatDate, formatCurrency } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';

export default function AdminMembersTab() {
  const toast = useToast();
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: '100' });
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      const [mRes, pRes, tRes] = await Promise.all([
        api.get(`/api/admin/members?${qs.toString()}`),
        api.get('/api/admin/plans'),
        api.get('/api/admin/trainers')
      ]);
      setMembers(mRes.members || []);
      setPlans(pRes.plans || []);
      setTrainers(tRes.trainers || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      full_name: '',
      email: '',
      phone: '',
      password: '',
      gender: 'Male',
      fitness_goal: '',
      assigned_trainer_id: '',
      plan_id: '',
      payment_method: 'cash',
      status: 'active'
    });
    setFormOpen(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setForm({
      full_name: m.full_name,
      email: m.email,
      phone: m.phone || '',
      gender: m.gender || '',
      fitness_goal: m.fitness_goal || '',
      assigned_trainer_id: m.assigned_trainer_id || '',
      status: m.status
    });
    setFormOpen(true);
  };

  const openDetail = async (m) => {
    try {
      const res = await api.get(`/api/admin/members/${m.id}`);
      setDetail(res);
      setDetailOpen(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        const res = await api.put(`/api/admin/members/${editing.id}`, form);
        toast.success(res.message);
      } else {
        const res = await api.post('/api/admin/members', form);
        toast.success(res.message);
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (m) => {
    if (!window.confirm(`Delete member ${m.full_name}? This removes all their records.`)) return;
    try {
      const res = await api.del(`/api/admin/members/${m.id}`);
      toast.success(res.message);
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-3 flex-1 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#666] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name, email, code..."
              className="forge-input pl-9 py-2.5 text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="forge-input py-2.5 text-xs sm:w-40"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] px-5 py-3 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Member
        </button>
      </div>

      <div className="bg-[#111111] border border-white/10 overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[780px]">
          <thead className="border-b border-white/10 text-[0.62rem] uppercase tracking-[0.16em] text-[#858585]">
            <tr>
              <th className="py-4 px-5">Member</th>
              <th className="py-4 px-5">Code</th>
              <th className="py-4 px-5">Plan</th>
              <th className="py-4 px-5">Trainer</th>
              <th className="py-4 px-5">Expiry</th>
              <th className="py-4 px-5">Status</th>
              <th className="py-4 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan={7} className="py-10 text-center text-[#666]">Loading members...</td></tr>
            ) : members.length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-[#666]">No members found.</td></tr>
            ) : (
              members.map((m) => (
                <tr key={m.id} className="hover:bg-[#161616]">
                  <td className="py-4 px-5">
                    <p className="font-semibold text-[#F5F5F5] text-sm">{m.full_name}</p>
                    <p className="text-[#777]">{m.email}</p>
                  </td>
                  <td className="py-4 px-5 font-mono text-[#A0A0A0]">{m.member_code}</td>
                  <td className="py-4 px-5 text-[#E0E0E0]">{m.current_plan_name}</td>
                  <td className="py-4 px-5 text-[#9A9A9A]">{m.trainer_name || 'Unassigned'}</td>
                  <td className="py-4 px-5 tabular-nums text-[#9A9A9A]">{m.expiry_date ? formatDate(m.expiry_date) : '—'}</td>
                  <td className="py-4 px-5"><StatusBadge status={m.status} /></td>
                  <td className="py-4 px-5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button onClick={() => openDetail(m)} className="p-2 border border-white/10 hover:border-[#FF5A1F] text-[#A0A0A0] hover:text-[#FF5A1F] cursor-pointer" title="View Profile">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => openEdit(m)} className="p-2 border border-white/10 hover:border-white/40 text-[#A0A0A0] hover:text-[#F5F5F5] cursor-pointer" title="Edit">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(m)} className="p-2 border border-white/10 hover:border-red-500/50 text-[#A0A0A0] hover:text-red-400 cursor-pointer" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Member Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Member' : 'Add New Member'}
        subtitle="Member Management"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Full Name *</label>
              <input required className="forge-input" value={form.full_name || ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Email *</label>
              <input required type="email" className="forge-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Phone</label>
              <input className="forge-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            {!editing ? (
              <div>
                <label className="forge-label">Initial Password</label>
                <input type="password" className="forge-input" placeholder="Default: Member@1234" value={form.password || ''} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
            ) : (
              <div>
                <label className="forge-label">Status</label>
                <select className="forge-input" value={form.status || 'active'} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="expired">Expired</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Assigned Trainer</label>
              <select className="forge-input" value={form.assigned_trainer_id || ''} onChange={(e) => setForm({ ...form, assigned_trainer_id: e.target.value })}>
                <option value="">Unassigned</option>
                {trainers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="forge-label">Fitness Goal</label>
              <input className="forge-input" value={form.fitness_goal || ''} onChange={(e) => setForm({ ...form, fitness_goal: e.target.value })} />
            </div>
          </div>

          {!editing && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/10">
              <div>
                <label className="forge-label">Assign Plan (Optional)</label>
                <select className="forge-input" value={form.plan_id || ''} onChange={(e) => setForm({ ...form, plan_id: e.target.value })}>
                  <option value="">No plan yet</option>
                  {plans.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatCurrency(p.monthly_price)})</option>)}
                </select>
              </div>
              <div>
                <label className="forge-label">Payment Method (Verified)</label>
                <select className="forge-input" value={form.payment_method || 'cash'} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
                  <option value="upi">UPI (GPay / PhonePe)</option>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
            </div>
          )}

          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setFormOpen(false)} className="px-5 py-2.5 border border-white/20 text-xs uppercase tracking-wider text-[#A0A0A0] cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-6 py-2.5 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase tracking-wider cursor-pointer">
              {editing ? 'Update Member' : 'Create Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Member Detail Modal */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detail?.member?.full_name || 'Member Profile'}
        subtitle={detail?.member?.member_code}
        wide
      >
        {detail && (
          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-b border-white/10 pb-5">
              <div><span className="text-[#666] block uppercase tracking-wider mb-1">Email</span>{detail.member.email}</div>
              <div><span className="text-[#666] block uppercase tracking-wider mb-1">Phone</span>{detail.member.phone || '—'}</div>
              <div><span className="text-[#666] block uppercase tracking-wider mb-1">Status</span><StatusBadge status={detail.member.status} /></div>
              <div><span className="text-[#666] block uppercase tracking-wider mb-1">Trainer</span>{detail.member.trainer_name || 'Unassigned'}</div>
              <div><span className="text-[#666] block uppercase tracking-wider mb-1">Joined</span>{formatDate(detail.member.joined_at)}</div>
              <div><span className="text-[#666] block uppercase tracking-wider mb-1">Goal</span>{detail.member.fitness_goal || '—'}</div>
            </div>

            <div>
              <h4 className="font-display text-lg uppercase mb-3">Memberships</h4>
              {detail.memberships.length === 0 ? <p className="text-[#666]">None recorded.</p> : (
                <div className="space-y-2">
                  {detail.memberships.map((ms) => (
                    <div key={ms.id} className="flex items-center justify-between p-3 bg-[#161616] border border-white/5">
                      <span><strong className="text-[#F5F5F5]">{ms.plan_name}</strong> ({formatDate(ms.start_date)} → {formatDate(ms.expiry_date)})</span>
                      <StatusBadge status={ms.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="font-display text-lg uppercase mb-3">Payments</h4>
              {detail.payments.length === 0 ? <p className="text-[#666]">None recorded.</p> : (
                <div className="space-y-2">
                  {detail.payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-3 bg-[#161616] border border-white/5">
                      <span><span className="font-mono text-[#A0A0A0] mr-2">{p.transaction_id}</span> {formatCurrency(p.final_amount)}</span>
                      <StatusBadge status={p.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
