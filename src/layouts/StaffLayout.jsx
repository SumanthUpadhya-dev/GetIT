import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronLeft, ChevronRight, LogOut, Menu, Shield, X } from 'lucide-react';
import { STAFF_NAV_ITEMS } from '../config/staffNavigation.js';
import { useAuth } from '../context/AuthContext.jsx';

export function StaffLayout() {
  const { profile, roles, isAdmin, hasPermission, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const visibleItems = STAFF_NAV_ITEMS.filter(
    (item) => !item.permission || hasPermission(item.permission)
  );

  const currentItem = visibleItems.find((item) =>
    item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path)
  );

  const handleSignOut = async () => {
    await signOut();
    navigate('/staff/login', { replace: true });
  };

  const renderNav = (isMobile = false) => (
    <nav aria-label="Staff navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={Boolean(item.exact)}
            title={collapsed && !isMobile ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                isActive ? 'bg-ink text-white' : 'text-ink-soft hover:bg-sand-100 hover:text-ink'
              } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-paper text-ink">
      <aside
        className={`hidden shrink-0 flex-col border-r border-line bg-white lg:flex ${
          collapsed ? 'w-20' : 'w-64'
        } transition-[width] duration-200`}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img
              src="/assets/brand/getit-logo-original.png"
              alt="GetIT"
              className="h-9 w-auto shrink-0 object-contain"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold uppercase tracking-tight text-ink">
                  GetIT Staff
                </p>
                <p className="truncate text-[11px] font-medium text-stone-500">Operations</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-sand-100 hover:text-ink"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {renderNav(false)}

        <div className="border-t border-line p-3">
          <button
            type="button"
            onClick={handleSignOut}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-soft hover:bg-sand-100 ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Staff navigation">
          <div className="fixed inset-0 bg-ink/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <span className="text-sm font-extrabold uppercase">GetIT Staff</span>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="rounded-lg p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(true)}
            <div className="border-t border-line p-3">
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-soft hover:bg-sand-100"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-paper/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-line bg-white p-2 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Staff Workspace
              </p>
              <p className="truncate text-sm font-bold text-ink">
                {currentItem?.label || 'Dashboard'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <NavLink
                to="/admin"
                className="hidden items-center gap-1 rounded-full border border-line bg-sand-100 px-3 py-1.5 text-xs font-bold text-ink hover:bg-sand-200 sm:inline-flex"
              >
                <Shield className="h-3.5 w-3.5" />
                Admin Panel
              </NavLink>
            )}
            <NavLink
              to="/staff/notifications"
              aria-label="Staff notifications"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink-soft hover:bg-sand-50"
            >
              <Bell className="h-4 w-4" />
            </NavLink>
            <div className="hidden items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-3 pr-2 sm:flex">
              <div className="text-right">
                <p className="max-w-[150px] truncate text-xs font-bold text-ink">
                  {profile?.full_name || profile?.email}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  {roles.map((r) => r.name).join(', ')}
                </p>
              </div>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sand-100 text-xs font-extrabold">
                {(profile?.full_name || profile?.email || 'S')[0].toUpperCase()}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
