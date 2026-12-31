import React from 'react';

const STATUS_MAP = {
  active: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/5',
  completed: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/5',
  resolved: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/5',
  pending: 'border-[#FF5A1F]/50 text-[#FF5A1F] bg-[#FF5A1F]/8',
  contacted: 'border-sky-400/40 text-sky-400 bg-sky-500/5',
  new: 'border-[#FF5A1F]/50 text-[#FF5A1F] bg-[#FF5A1F]/8',
  expired: 'border-red-500/40 text-red-400 bg-red-500/5',
  failed: 'border-red-500/40 text-red-400 bg-red-500/5',
  suspended: 'border-red-500/40 text-red-400 bg-red-500/5',
  refunded: 'border-white/25 text-[#858585] bg-white/5',
  cancelled: 'border-white/20 text-[#858585] bg-white/5',
  inactive: 'border-white/20 text-[#858585] bg-white/5'
};

export default function StatusBadge({ status }) {
  const key = String(status || 'inactive').toLowerCase();
  const styles = STATUS_MAP[key] || STATUS_MAP.inactive;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 border text-[0.65rem] font-semibold uppercase tracking-[0.14em] ${styles}`}>
      {key}
    </span>
  );
}
