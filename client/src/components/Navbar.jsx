import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight, LogOut, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { to: '/', label: 'Home', sectionId: 'home' },
  { to: '/about', label: 'About', sectionId: 'intro' },
  { to: '/plans', label: 'Memberships', sectionId: 'memberships' },
  { to: '/programs', label: 'Programs', sectionId: 'programs' },
  { to: '/trainers', label: 'Trainers', sectionId: 'trainers' },
  { to: '/contact', label: 'Contact', sectionId: 'contact-cta' }
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('/');
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';

  useEffect(() => {
    const computeNavState = () => {
      const y = window.scrollY;
      setScrolled(y > 40);

      if (location.pathname !== '/') return;

      // Scroll-spy: move the active underline to whichever section spans the upper viewport
      const probeY = y + Math.min(280, window.innerHeight * 0.35);
      let current = '/';

      for (const item of NAV_LINKS) {
        const el = document.getElementById(item.sectionId);
        if (!el) continue;
        if (el.offsetTop <= probeY) {
          current = item.to;
        }
      }

      // Near very bottom of page highlight Contact
      const nearBottom = y + window.innerHeight >= document.documentElement.scrollHeight - 80;
      if (nearBottom) {
        current = '/contact';
      }

      setActiveSection(current);
    };

    computeNavState();
    window.addEventListener('scroll', computeNavState, { passive: true });
    window.addEventListener('resize', computeNavState, { passive: true });
    return () => {
      window.removeEventListener('scroll', computeNavState);
      window.removeEventListener('resize', computeNavState);
    };
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleNavClick = (e, link) => {
    if (isHome) {
      const el = document.getElementById(link.sectionId);
      if (el) {
        e.preventDefault();
        setMobileOpen(false);
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveSection(link.to);
      }
    }
  };

  const isLinkActive = (link) => {
    if (isHome) return activeSection === link.to;
    return link.to === '/' ? location.pathname === '/' : location.pathname.startsWith(link.to);
  };

  const isHomeTop = isHome && !scrolled && !mobileOpen;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isHomeTop
          ? 'bg-gradient-to-b from-[#090909]/85 to-transparent border-b border-transparent'
          : 'bg-[#090909]/95 backdrop-blur-md border-b border-white/10'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 h-20 flex items-center justify-between">
        {/* Brand Wordmark */}
        <Link to="/" onClick={(e) => handleNavClick(e, NAV_LINKS[0])} className="flex items-center gap-3 group shrink-0">
          <div className="w-2 h-7 bg-[#FF5A1F] transition-transform duration-300 group-hover:scale-y-110" />
          <div className="flex flex-col leading-none">
            <span className="font-display font-extrabold text-[1.55rem] tracking-[0.06em] text-[#F5F5F5]">
              IRONFORGE
            </span>
            <span className="text-[0.58rem] font-semibold tracking-[0.34em] text-[#858585] uppercase mt-0.5">
              Fitness Club
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-8">
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(link);
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={(e) => handleNavClick(e, link)}
                className={`relative text-[0.75rem] font-medium uppercase tracking-[0.16em] transition-colors py-1 ${
                  active ? 'text-[#F5F5F5]' : 'text-[#858585] hover:text-[#F5F5F5]'
                }`}
              >
                {link.label}
                <span
                  className={`absolute left-0 right-0 -bottom-1 h-[1.5px] bg-[#FF5A1F] transition-all duration-300 origin-left ${
                    active ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                  }`}
                />
              </NavLink>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-4 shrink-0">
          {user ? (
            <>
              <Link
                to={user.role === 'admin' ? '/admin' : '/member'}
                className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] px-4 py-2.5 border border-white/20 text-[#F5F5F5] hover:border-[#FF5A1F] hover:text-[#FF5A1F] transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                {user.role === 'admin' ? 'Admin Panel' : 'Member Portal'}
              </Link>
              <button
                onClick={handleLogout}
                className="p-2.5 text-[#858585] hover:text-[#F5F5F5] border border-white/10 hover:border-white/30 transition-colors cursor-pointer"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login?portal=admin"
                className="flex items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-[#858585] hover:text-[#FF5A1F] transition-colors px-2.5 py-2"
                title="Admin Console Login"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </Link>
              <Link
                to="/login"
                className="text-[0.72rem] font-medium uppercase tracking-[0.16em] text-[#F5F5F5] hover:text-[#FF5A1F] transition-colors px-3 py-2"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="flex items-center gap-1.5 bg-[#FF5A1F] hover:bg-[#D94612] text-[#090909] text-[0.72rem] font-bold uppercase tracking-[0.14em] px-5 py-2.5 transition-colors"
              >
                Join The Forge
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden p-2 text-[#F5F5F5] border border-white/15 cursor-pointer"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#090909] border-t border-white/10 px-6 py-8 flex flex-col gap-5">
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(link);
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={(e) => handleNavClick(e, link)}
                className={`font-display text-3xl uppercase tracking-wide ${
                  active ? 'text-[#FF5A1F]' : 'text-[#F5F5F5]'
                }`}
              >
                {link.label}
              </NavLink>
            );
          })}
          <div className="border-t border-white/10 pt-5 flex flex-col gap-3">
            {user ? (
              <>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/member'}
                  className="bg-[#FF5A1F] text-[#090909] text-center py-3.5 text-xs font-bold uppercase tracking-[0.16em]"
                >
                  {user.role === 'admin' ? 'Admin Dashboard' : 'Member Dashboard'}
                </Link>
                <button
                  onClick={handleLogout}
                  className="border border-white/20 text-[#F5F5F5] py-3.5 text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="border border-white/20 text-[#F5F5F5] text-center py-3.5 text-xs font-semibold uppercase tracking-[0.16em]"
                >
                  Member Sign In
                </Link>
                <Link
                  to="/login?portal=admin"
                  className="border border-[#FF5A1F]/40 text-[#FF5A1F] text-center py-3.5 text-xs font-semibold uppercase tracking-[0.16em]"
                >
                  Admin Login
                </Link>
                <Link
                  to="/register"
                  className="bg-[#FF5A1F] text-[#090909] text-center py-3.5 text-xs font-bold uppercase tracking-[0.16em]"
                >
                  Join The Forge
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
