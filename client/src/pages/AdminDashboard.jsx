import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Tag,
  UserCheck,
  Dumbbell,
  CalendarCheck,
  Receipt,
  MessageSquare,
  Settings,
  LogOut,
  Menu,
  X,
  Home
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AdminOverviewTab from './admin/AdminOverviewTab';
import AdminMembersTab from './admin/AdminMembersTab';
import { AdminPlansTab, AdminCouponsTab } from './admin/AdminPlansCouponsTab';
import { AdminTrainersTab, AdminProgramsTab } from './admin/AdminTrainersProgramsTab';
import { AdminAttendanceTab, AdminPaymentsTab, AdminEnquiriesTab, AdminSettingsTab } from './admin/AdminOpsTabs';

const ADMIN_NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'plans', label: 'Memberships', icon: CreditCard },
  { id: 'coupons', label: 'Coupons', icon: Tag },
  { id: 'trainers', label: 'Trainers', icon: UserCheck },
  { id: 'programs', label: 'Programs', icon: Dumbbell },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'payments', label: 'Payments', icon: Receipt },
  { id: 'enquiries', label: 'Enquiries', icon: MessageSquare },
  { id: 'settings', label: 'Settings', icon: Settings }
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const selectTab = (id) => {
    setTab(id);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5] flex">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/75 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Admin Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-[#0D0D0D] border-r border-white/10 z-50 flex flex-col justify-between transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-20 px-6 flex items-center justify-between border-b border-white/10 shrink-0">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-2 h-6 bg-[#FF5A1F]" />
              <div className="leading-none">
                <span className="font-display font-extrabold text-xl tracking-[0.06em] block">IRONFORGE</span>
                <span className="text-[0.55rem] uppercase tracking-[0.26em] text-[#FF5A1F]">Admin Console</span>
              </div>
            </Link>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-[#858585]">
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-0.5 overflow-y-auto flex-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#171717] text-[#F5F5F5] border-l-2 border-[#FF5A1F]'
                      : 'text-[#858585] hover:text-[#F5F5F5] hover:bg-[#131313] border-l-2 border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#FF5A1F]' : ''}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-1 shrink-0">
          <div className="px-4 py-2 mb-2">
            <p className="text-xs font-semibold text-[#F5F5F5] truncate">{user?.full_name}</p>
            <p className="text-[0.65rem] text-[#666] truncate">{user?.email}</p>
          </div>
          <Link to="/" className="w-full flex items-center gap-2.5 px-4 py-2 text-xs uppercase tracking-[0.14em] text-[#858585] hover:text-[#F5F5F5]">
            <Home className="w-4 h-4" /> Public Website
          </Link>
          <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-4 py-2 text-xs uppercase tracking-[0.14em] text-[#858585] hover:text-red-400 cursor-pointer">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-20 px-5 sm:px-8 border-b border-white/10 bg-[#090909]/95 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 border border-white/15">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-[0.65rem] uppercase tracking-[0.22em] text-[#FF5A1F]">Operations</p>
              <h1 className="font-display font-bold uppercase text-2xl leading-none mt-0.5">
                {ADMIN_NAV.find((n) => n.id === tab)?.label}
              </h1>
            </div>
          </div>
          <span className="hidden sm:inline-block text-[0.65rem] font-semibold uppercase tracking-[0.18em] px-3 py-1.5 border border-white/15 text-[#858585]">
            Role: Administrator
          </span>
        </header>

        <main className="p-5 sm:p-8 lg:p-10 flex-1 max-w-[1400px] w-full">
          {tab === 'overview' && <AdminOverviewTab onNavigate={selectTab} />}
          {tab === 'members' && <AdminMembersTab />}
          {tab === 'plans' && <AdminPlansTab />}
          {tab === 'coupons' && <AdminCouponsTab />}
          {tab === 'trainers' && <AdminTrainersTab />}
          {tab === 'programs' && <AdminProgramsTab />}
          {tab === 'attendance' && <AdminAttendanceTab />}
          {tab === 'payments' && <AdminPaymentsTab />}
          {tab === 'enquiries' && <AdminEnquiriesTab />}
          {tab === 'settings' && <AdminSettingsTab />}
        </main>
      </div>
    </div>
  );
}
