import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, subtitle, children, wide = false }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className={`relative w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} max-h-[90vh] flex flex-col bg-[#111111] border border-white/15 shadow-2xl animate-fade-up`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/10 shrink-0">
          <div>
            {subtitle && (
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#FF5A1F] mb-1">
                {subtitle}
              </p>
            )}
            <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[#F5F5F5]">
              {title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#858585] hover:text-[#F5F5F5] border border-white/10 hover:border-white/30 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-6 flex-1">{children}</div>
      </div>
    </div>
  );
}
