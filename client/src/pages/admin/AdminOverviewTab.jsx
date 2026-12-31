import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { api, formatCurrency, formatDateTime } from '../../lib/api';
import StatusBadge from '../../components/StatusBadge';

export default function AdminOverviewTab({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/admin/overview')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-28 bg-[#111111] border border-white/10 animate-pulse" />
        ))}
      </div>
    );
  }

  const { kpis, charts, recentPayments, recentEnquiries } = data;

  const kpiCards = [
    { label: 'Total Members', value: kpis.totalMembers, sub: `${kpis.newRegistrations} joined (30d)` },
    { label: 'Active Memberships', value: kpis.activeMembers, sub: 'Currently active', accent: 'text-emerald-400' },
    { label: 'Expired Memberships', value: kpis.expiredMemberships, sub: `${kpis.inactiveMembers} inactive`, accent: kpis.expiredMemberships > 0 ? 'text-red-400' : '' },
    { label: 'Total Revenue', value: formatCurrency(kpis.totalRevenue), sub: 'Completed payments' },
    { label: 'Monthly Revenue', value: formatCurrency(kpis.monthlyRevenue), sub: 'Current month' },
    { label: 'Pending Verification', value: formatCurrency(kpis.pendingPaymentsAmount), sub: `${kpis.pendingPaymentsCount} pending invoices`, accent: 'text-[#FF5A1F]' }
  ];

  return (
    <div className="space-y-8">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-white/10 bg-[#111111]">
        {kpiCards.map((c) => (
          <div
            key={c.label}
            className="p-6 border-b border-r border-white/10"
          >
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#858585]">
              {c.label}
            </p>
            <p className={`font-display font-extrabold text-4xl sm:text-5xl tabular-nums mt-2 ${c.accent || 'text-[#F5F5F5]'}`}>
              {c.value}
            </p>
            <p className="text-xs text-[#6E6E6E] mt-1.5">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#111111] border border-white/10 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-[0.65rem] uppercase tracking-[0.2em] text-[#FF5A1F]">Analytics</p>
              <h3 className="font-display font-bold uppercase text-2xl mt-0.5">Monthly Revenue (6M)</h3>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="label" stroke="#666" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#666" fontSize={11} tickLine={false} axisLine={false} width={64} tickFormatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#151515', border: '1px solid rgba(255,255,255,0.15)', color: '#F5F5F5', fontSize: 12 }}
                  formatter={(v) => [formatCurrency(v), 'Revenue']}
                />
                <Bar dataKey="value" fill="#FF5A1F" radius={[0, 0, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#111111] border border-white/10 p-6">
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-[#858585]">Growth</p>
          <h3 className="font-display font-bold uppercase text-2xl mt-0.5 mb-6">New Registrations</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.membershipGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="label" stroke="#666" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#666" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#151515', border: '1px solid rgba(255,255,255,0.15)', color: '#F5F5F5', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="value" stroke="#F5F5F5" fill="#FF5A1F" fillOpacity={0.18} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Plan Popularity & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#111111] border border-white/10 overflow-x-auto">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <h3 className="font-display font-bold uppercase text-xl">Recent Transactions</h3>
            <button onClick={() => onNavigate('payments')} className="text-[0.68rem] uppercase tracking-[0.16em] text-[#FF5A1F] cursor-pointer">
              View All →
            </button>
          </div>
          <table className="w-full text-left text-xs min-w-[500px]">
            <thead className="border-b border-white/10 text-[0.6rem] uppercase tracking-[0.16em] text-[#777]">
              <tr>
                <th className="py-3 px-5">Member</th>
                <th className="py-3 px-5">Plan</th>
                <th className="py-3 px-5">Amount</th>
                <th className="py-3 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {recentPayments.map((p) => (
                <tr key={p.id} className="hover:bg-[#161616]">
                  <td className="py-3.5 px-5">
                    <span className="font-medium text-[#F5F5F5] block">{p.member_name}</span>
                    <span className="text-[0.65rem] font-mono text-[#666]">{p.transaction_id}</span>
                  </td>
                  <td className="py-3.5 px-5 text-[#A0A0A0]">{p.plan_name}</td>
                  <td className="py-3.5 px-5 tabular-nums font-semibold">{formatCurrency(p.final_amount)}</td>
                  <td className="py-3.5 px-5"><StatusBadge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 bg-[#111111] border border-white/10">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <h3 className="font-display font-bold uppercase text-xl">Recent Enquiries</h3>
            <button onClick={() => onNavigate('enquiries')} className="text-[0.68rem] uppercase tracking-[0.16em] text-[#FF5A1F] cursor-pointer">
              View All →
            </button>
          </div>
          <div className="divide-y divide-white/5">
            {recentEnquiries.length === 0 ? (
              <p className="p-6 text-xs text-[#777]">No enquiries received yet.</p>
            ) : (
              recentEnquiries.map((e) => (
                <div key={e.id} className="p-5 hover:bg-[#161616]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-[#F5F5F5]">{e.full_name}</p>
                      <p className="text-xs text-[#858585] mt-0.5">{e.subject}</p>
                    </div>
                    <StatusBadge status={e.status} />
                  </div>
                  <p className="text-[0.65rem] text-[#666] mt-2">{formatDateTime(e.created_at)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
