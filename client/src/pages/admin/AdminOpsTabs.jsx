import React, { useEffect, useState, useCallback } from 'react';
import { LogIn, LogOut, Trash2, Plus, ShieldAlert, Mail } from 'lucide-react';
import { api, formatCurrency, formatDate, formatDateTime } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';

export function AdminAttendanceTab() {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [members, setMembers] = useState([]);
  const [missedData, setMissedData] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [notes, setNotes] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sendingAll, setSendingAll] = useState(false);

  const load = useCallback(async () => {
    try {
      const qs = dateFilter ? `?date=${dateFilter}` : '';
      const [aRes, mRes, missRes] = await Promise.all([
        api.get(`/api/admin/attendance${qs}`),
        api.get('/api/admin/members?limit=100'),
        api.get(`/api/admin/missed-gym${qs}`)
      ]);
      setRecords(aRes.attendance || []);
      setMembers(mRes.members || []);
      setMissedData(missRes);
    } catch (err) {
      toast.error(err.message);
    }
  }, [dateFilter]);

  useEffect(() => { load(); }, [load]);

  const sendAllMissedAlerts = async () => {
    setSendingAll(true);
    try {
      const res = await api.post('/api/admin/missed-gym/send-alerts', {
        date: dateFilter || undefined
      });
      if (res.sentCount > 0) {
        toast.success(res.message);
      } else {
        toast.warning(res.message);
      }
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSendingAll(false);
    }
  };

  const sendSingleMissedAlert = async (memberId) => {
    try {
      const res = await api.post(`/api/admin/missed-gym/send/${memberId}`, {
        date: dateFilter || undefined
      });
      if (res.result?.emailStatus === 'sent') {
        toast.success(res.message);
      } else {
        toast.warning(res.message);
      }
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const checkIn = async (e) => {
    e.preventDefault();
    if (!selectedMemberId) return;
    try {
      const res = await api.post('/api/admin/attendance/check-in', {
        member_id: Number(selectedMemberId),
        notes: notes || 'Front Desk Check-in'
      });
      toast.success(res.message);
      setNotes('');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const checkOut = async (id) => {
    try {
      const res = await api.patch(`/api/admin/attendance/${id}/check-out`, {});
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async (id) => {
    try {
      const res = await api.del(`/api/admin/attendance/${id}`);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={checkIn} className="bg-[#111111] border border-white/10 p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5">
          <label className="forge-label">Select Member</label>
          <select required className="forge-input py-2.5 text-xs" value={selectedMemberId} onChange={(e) => setSelectedMemberId(e.target.value)}>
            <option value="">Choose member...</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.full_name} ({m.member_code})</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-4">
          <label className="forge-label">Session Notes</label>
          <input className="forge-input py-2.5 text-xs" placeholder="e.g. Strength Block" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <div className="md:col-span-3">
          <button type="submit" className="w-full py-2.5 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer">
            <LogIn className="w-4 h-4" /> Record Check-In
          </button>
        </div>
      </form>

      <div className="flex items-center justify-between gap-4">
        <p className="text-xs uppercase tracking-[0.16em] text-[#858585]">{records.length} Records</p>
        <input type="date" className="forge-input py-2 text-xs w-44" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
      </div>

      {/* Missed Gym Day Tracker & Email Alerts */}
      {missedData && (
        <div className="space-y-4 border border-white/10 bg-[#111111] p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#FF5A1F]">
                Discipline Tracker &bull; {formatDate(missedData.date)}
              </p>
              <h3 className="font-display font-bold uppercase text-2xl mt-0.5">
                Missed Gym Today &amp; Email Alerts
              </h3>
              <p className="text-xs text-[#858585] mt-1">
                Active: {missedData.summary.activeCount} &bull; Present: <span className="text-emerald-400">{missedData.summary.presentToday}</span> &bull; Missed: <span className="text-[#FF5A1F]">{missedData.summary.missedToday}</span> &bull; Alerts Logged: {missedData.summary.alertsRecordedToday}
              </p>
            </div>
            <button
              type="button"
              disabled={sendingAll || missedData.summary.missedToday === 0}
              onClick={sendAllMissedAlerts}
              className="inline-flex items-center justify-center gap-2 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.14em] px-5 py-3 cursor-pointer disabled:opacity-50"
            >
              <Mail className="w-4 h-4" />
              {sendingAll ? 'Processing...' : 'Send Alerts to All Absent'}
            </button>
          </div>

          {!missedData.emailConfig?.configured && (
            <div className="p-3.5 border border-[#FF5A1F]/40 bg-[#FF5A1F]/5 flex items-start gap-2.5 text-xs text-[#D5D5D5]">
              <ShieldAlert className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
              <span>{missedData.emailConfig?.notice}</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="border-b border-white/10 text-[0.62rem] uppercase tracking-[0.16em] text-[#858585]">
                <tr>
                  <th className="py-3 px-4">Active Member</th>
                  <th className="py-3 px-4">Status ({formatDate(missedData.date)})</th>
                  <th className="py-3 px-4">Missed (Month)</th>
                  <th className="py-3 px-4">Total Missed</th>
                  <th className="py-3 px-4">Alert Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {missedData.members.map((m) => (
                  <tr key={m.id} className="hover:bg-[#161616]">
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#F5F5F5] block">{m.full_name}</span>
                      <span className="text-[#666]">{m.email}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={m.checked_in_today ? 'active' : 'expired'} />
                      <span className="ml-2 text-[0.65rem] text-[#858585]">
                        {m.checked_in_today ? 'Present' : 'Missed'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 tabular-nums font-semibold text-[#FF5A1F]">{m.missed_this_month}</td>
                    <td className="py-3.5 px-4 tabular-nums font-semibold">{m.total_missed}</td>
                    <td className="py-3.5 px-4">
                      {m.alert_sent_today ? (
                        <StatusBadge status={m.today_alert_status === 'sent' ? 'completed' : m.today_alert_status === 'failed' ? 'failed' : 'pending'} />
                      ) : (
                        <span className="text-[#666]">Not sent</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {!m.checked_in_today && !m.alert_sent_today ? (
                        <button
                          type="button"
                          onClick={() => sendSingleMissedAlert(m.id)}
                          className="px-3 py-1.5 border border-white/20 hover:border-[#FF5A1F] hover:text-[#FF5A1F] text-[0.65rem] uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Mail className="w-3 h-3" /> Send Email
                        </button>
                      ) : (
                        <span className="text-[0.65rem] text-[#555] uppercase">
                          {m.checked_in_today ? 'Checked in' : 'Alerted'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-[#111111] border border-white/10 overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[680px]">
          <thead className="border-b border-white/10 text-[0.62rem] uppercase tracking-[0.16em] text-[#858585]">
            <tr>
              <th className="py-4 px-5">Member</th>
              <th className="py-4 px-5">Date</th>
              <th className="py-4 px-5">Check In</th>
              <th className="py-4 px-5">Check Out</th>
              <th className="py-4 px-5">Notes</th>
              <th className="py-4 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {records.map((r) => (
              <tr key={r.id} className="hover:bg-[#161616]">
                <td className="py-4 px-5">
                  <span className="font-semibold text-sm text-[#F5F5F5] block">{r.member_name}</span>
                  <span className="font-mono text-[#666]">{r.member_code}</span>
                </td>
                <td className="py-4 px-5">{formatDate(r.attendance_date)}</td>
                <td className="py-4 px-5">{formatDateTime(r.check_in_time)}</td>
                <td className="py-4 px-5 text-[#9A9A9A]">{r.check_out_time ? formatDateTime(r.check_out_time) : 'Still in club'}</td>
                <td className="py-4 px-5 text-[#858585]">{r.notes || '—'}</td>
                <td className="py-4 px-5 text-right">
                  <div className="inline-flex gap-1.5">
                    {!r.check_out_time && (
                      <button onClick={() => checkOut(r.id)} className="px-2.5 py-1.5 border border-white/15 text-[0.65rem] uppercase hover:border-[#FF5A1F] hover:text-[#FF5A1F] inline-flex items-center gap-1 cursor-pointer">
                        <LogOut className="w-3 h-3" /> Out
                      </button>
                    )}
                    <button onClick={() => remove(r.id)} className="p-1.5 border border-white/10 text-[#858585] hover:text-red-400 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminPaymentsTab() {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [gatewayConfig, setGatewayConfig] = useState(null);
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ member_id: '', plan_id: '', coupon_code: '', payment_method: 'cash', mark_pending: false, notes: '' });

  const load = useCallback(async () => {
    try {
      const qs = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const [payRes, mRes, pRes] = await Promise.all([
        api.get(`/api/admin/payments${qs}`),
        api.get('/api/admin/members?limit=100'),
        api.get('/api/admin/plans')
      ]);
      setPayments(payRes.payments || []);
      setGatewayConfig(payRes.gatewayConfig || null);
      setMembers(mRes.members || []);
      setPlans(pRes.plans || []);
    } catch (err) {
      toast.error(err.message);
    }
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (id, status) => {
    try {
      const res = await api.patch(`/api/admin/payments/${id}/status`, { status });
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const recordPayment = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/admin/payments', {
        ...form,
        member_id: Number(form.member_id),
        plan_id: Number(form.plan_id)
      });
      toast.success(res.message);
      setOpen(false);
      setForm({ member_id: '', plan_id: '', coupon_code: '', payment_method: 'cash', mark_pending: false, notes: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const totalCompleted = payments.filter((p) => p.status === 'completed').reduce((s, p) => s + Number(p.final_amount || 0), 0);

  return (
    <div className="space-y-6">
      {gatewayConfig && !gatewayConfig.liveMode && (
        <div className="p-4 border border-[#FF5A1F]/40 bg-[#FF5A1F]/5 flex items-start gap-3 text-xs text-[#E0E0E0]">
          <ShieldAlert className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
          <span>{gatewayConfig.notice}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <select className="forge-input py-2.5 text-xs w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
          <span className="text-xs text-[#858585]">
            Completed Total: <strong className="text-[#F5F5F5] tabular-nums">{formatCurrency(totalCompleted)}</strong>
          </span>
        </div>
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] px-5 py-3 cursor-pointer">
          <Plus className="w-4 h-4" /> Record Desk Payment
        </button>
      </div>

      <div className="bg-[#111111] border border-white/10 overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[820px]">
          <thead className="border-b border-white/10 text-[0.62rem] uppercase tracking-[0.16em] text-[#858585]">
            <tr>
              <th className="py-4 px-5">Transaction</th>
              <th className="py-4 px-5">Member</th>
              <th className="py-4 px-5">Plan</th>
              <th className="py-4 px-5">Amount</th>
              <th className="py-4 px-5">Method</th>
              <th className="py-4 px-5">Status</th>
              <th className="py-4 px-5 text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {payments.map((p) => (
              <tr key={p.id} className="hover:bg-[#161616]">
                <td className="py-4 px-5">
                  <span className="font-mono text-[#F5F5F5] block">{p.transaction_id}</span>
                  <span className="text-[#666]">{formatDateTime(p.paid_at)}</span>
                </td>
                <td className="py-4 px-5">
                  <span className="font-medium block">{p.member_name}</span>
                  <span className="text-[#666]">{p.member_code}</span>
                </td>
                <td className="py-4 px-5">{p.plan_name}</td>
                <td className="py-4 px-5 tabular-nums font-semibold">
                  {formatCurrency(p.final_amount)}
                  {Number(p.discount_amount) > 0 && (
                    <span className="block text-[0.62rem] text-emerald-400">-{formatCurrency(p.discount_amount)} ({p.coupon_code})</span>
                  )}
                </td>
                <td className="py-4 px-5 uppercase text-[#9A9A9A]">{p.payment_method}</td>
                <td className="py-4 px-5"><StatusBadge status={p.status} /></td>
                <td className="py-4 px-5 text-right">
                  <select
                    className="bg-[#0B0B0B] border border-white/15 px-2 py-1 text-[0.68rem] uppercase text-[#C8C8C8]"
                    value={p.status}
                    onChange={(e) => updateStatus(p.id, e.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Record Front Desk Payment">
        <form onSubmit={recordPayment} className="space-y-4">
          <div>
            <label className="forge-label">Member *</label>
            <select required className="forge-input" value={form.member_id} onChange={(e) => setForm({ ...form, member_id: e.target.value })}>
              <option value="">Select member...</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.full_name} ({m.member_code})</option>)}
            </select>
          </div>
          <div>
            <label className="forge-label">Membership Plan *</label>
            <select required className="forge-input" value={form.plan_id} onChange={(e) => setForm({ ...form, plan_id: e.target.value })}>
              <option value="">Select plan...</option>
              {plans.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatCurrency(p.monthly_price)}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Payment Method</label>
              <select className="forge-input" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
                <option value="upi">UPI (GPay / PhonePe)</option>
                <option value="cash">Cash</option>
                <option value="card">Card (Terminal)</option>
                <option value="bank_transfer">Bank Transfer (IMPS / NEFT)</option>
              </select>
            </div>
            <div>
              <label className="forge-label">Coupon Code</label>
              <input className="forge-input uppercase" value={form.coupon_code} onChange={(e) => setForm({ ...form, coupon_code: e.target.value.toUpperCase() })} />
            </div>
          </div>
          <div>
            <label className="forge-label">Notes</label>
            <input className="forge-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#C8C8C8]">
            <input type="checkbox" checked={form.mark_pending} onChange={(e) => setForm({ ...form, mark_pending: e.target.checked })} />
            Mark as Pending (awaiting funds)
          </label>
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className="px-5 py-2.5 border border-white/20 text-xs uppercase text-[#A0A0A0] cursor-pointer">Cancel</button>
            <button type="submit" className="px-6 py-2.5 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase cursor-pointer">Save Payment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminEnquiriesTab() {
  const toast = useToast();
  const [enquiries, setEnquiries] = useState([]);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('new');
  const [adminNotes, setAdminNotes] = useState('');

  const load = useCallback(async () => {
    try {
      const qs = filter !== 'all' ? `?status=${filter}` : '';
      const res = await api.get(`/api/admin/enquiries${qs}`);
      setEnquiries(res.enquiries || []);
    } catch (err) {
      toast.error(err.message);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const openModal = (e) => {
    setSelected(e);
    setStatus(e.status);
    setAdminNotes(e.admin_notes || '');
  };

  const handleSave = async (ev) => {
    ev.preventDefault();
    try {
      const res = await api.patch(`/api/admin/enquiries/${selected.id}`, { status, admin_notes: adminNotes });
      toast.success(res.message);
      setSelected(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this enquiry?')) return;
    try {
      const res = await api.del(`/api/admin/enquiries/${id}`);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        {['all', 'new', 'contacted', 'resolved'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-2 text-[0.68rem] uppercase tracking-[0.14em] border cursor-pointer ${
              filter === s ? 'bg-[#FF5A1F] border-[#FF5A1F] text-[#090909] font-bold' : 'border-white/15 text-[#9A9A9A]'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {enquiries.length === 0 ? (
          <div className="p-12 bg-[#111111] border border-white/10 text-center text-sm text-[#777]">No enquiries in this queue.</div>
        ) : (
          enquiries.map((e) => (
            <div key={e.id} className="bg-[#111111] border border-white/10 p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="font-display font-bold uppercase text-2xl">{e.subject}</h3>
                  <StatusBadge status={e.status} />
                </div>
                <p className="text-xs text-[#A0A0A0]">
                  <strong className="text-[#F5F5F5]">{e.full_name}</strong> &bull; {e.email} {e.phone ? `• ${e.phone}` : ''} &bull; {formatDateTime(e.created_at)}
                </p>
                <p className="text-sm text-[#C8C8C8] leading-relaxed pt-2">{e.message}</p>
                {e.admin_notes && (
                  <p className="text-xs text-[#FF5A1F] pt-2 border-t border-white/10">Response note: {e.admin_notes}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => openModal(e)} className="px-4 py-2 border border-white/20 hover:border-[#FF5A1F] text-xs uppercase tracking-wider cursor-pointer">
                  Update / Respond
                </button>
                <button onClick={() => remove(e.id)} className="p-2 border border-white/10 text-[#858585] hover:text-red-400 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Respond To Enquiry">
        {selected && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="p-3 bg-[#161616] text-xs text-[#C8C8C8]">
              <p className="font-semibold text-[#F5F5F5] mb-1">{selected.full_name} ({selected.email})</p>
              <p>{selected.message}</p>
            </div>
            <div>
              <label className="forge-label">Enquiry Status</label>
              <select className="forge-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
            <div>
              <label className="forge-label">Internal Response Notes</label>
              <textarea rows={4} className="forge-input" value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} placeholder="Log follow-up details or response summary..." />
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button type="button" onClick={() => setSelected(null)} className="px-5 py-2.5 border border-white/20 text-xs uppercase text-[#A0A0A0] cursor-pointer">Cancel</button>
              <button type="submit" className="px-6 py-2.5 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase cursor-pointer">Save Update</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export function AdminSettingsTab() {
  const toast = useToast();
  const [settings, setSettings] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/admin/settings')
      .then((res) => setSettings(res.settings || {}))
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/api/admin/settings', settings);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    ['gym_name', 'Brand Name'],
    ['tagline', 'Brand Tagline'],
    ['founded_year', 'Founded Year'],
    ['contact_email', 'Contact Email'],
    ['contact_phone', 'Contact Phone'],
    ['address', 'Club Address'],
    ['opening_hours', 'Opening Hours'],
    ['instagram_url', 'Instagram URL'],
    ['youtube_url', 'YouTube URL']
  ];

  return (
    <form onSubmit={handleSave} className="bg-[#111111] border border-white/10 p-8 max-w-3xl space-y-5">
      <h3 className="font-display font-bold uppercase text-2xl border-b border-white/10 pb-4">Club &amp; Website Settings</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {fields.map(([key, label]) => (
          <div key={key} className={key === 'address' ? 'sm:col-span-2' : ''}>
            <label className="forge-label">{label}</label>
            <input
              className="forge-input"
              value={settings[key] || ''}
              onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
            />
          </div>
        ))}
      </div>
      <div className="pt-4">
        <button type="submit" disabled={saving} className="bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] px-8 py-3.5 cursor-pointer">
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}
