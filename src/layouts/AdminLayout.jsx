import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  X,
  ShieldAlert
} from 'lucide-react';
import { ADMIN_NAV_GROUPS } from '../config/navigation.js';
import { useAuth } from '../context/AuthContext.jsx';

export function AdminLayout() {
  const { profile, roles, hasPermission, signOut } = useAuth();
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

  const visibleGroups = ADMIN_NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => hasPermission(item.permission))
  })).filter((g) => g.items.length > 0);

  const currentItem = ADMIN_NAV_GROUPS.flatMap((g) => g.items).find((item) =>
    item.path === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(item.path)
  );

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  const renderNav = (isMobile = false) => (
    <nav aria-label="Admin navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {visibleGroups.map((group) => (
        <div key={group.group}>
          {(!collapsed || isMobile) && (
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500">
              {group.group}
            </p>
          )}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.path === '/admin'}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                        isActive
                          ? 'bg-ink text-white'
                          : 'text-ink-soft hover:bg-sand-100 hover:text-ink'
                      } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-paper text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-line bg-white lg:flex ${
          collapsed ? 'w-20' : 'w-68'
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
                  GetIT Admin
                </p>
                <p className="truncate text-[11px] font-medium text-stone-500">Phase 1 Ops</p>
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
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-soft hover:bg-sand-100 hover:text-ink ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/brand/getit-logo-original.png"
                  alt="GetIT"
                  className="h-9 w-auto object-contain"
                />
                <span className="text-sm font-extrabold uppercase tracking-tight">GetIT Admin</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-2 text-stone-500 hover:bg-sand-100"
              >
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
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-paper/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-line bg-white p-2 text-ink hover:bg-sand-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                GetIT Operations
              </p>
              <p className="truncate text-sm font-bold text-ink">
                {currentItem?.label || 'Admin Workspace'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/"
              className="hidden rounded-full border border-line bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-sand-50 sm:inline-flex"
            >
              Storefront →
            </NavLink>
            {hasPermission('notifications.view') && (
              <NavLink
                to="/admin/notifications"
                aria-label="Admin notifications"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink-soft hover:bg-sand-50 hover:text-ink"
              >
                <Bell className="h-4 w-4" />
              </NavLink>
            )}
            <div className="hidden items-center gap-2.5 rounded-full border border-line bg-white py-1.5 pl-3 pr-2 sm:flex">
              <div className="text-right">
                <p className="max-w-[160px] truncate text-xs font-bold text-ink">
                  {profile?.full_name || profile?.email}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  {roles.map((r) => r.name).join(', ')}
                </p>
              </div>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sand-100 text-xs font-extrabold text-ink">
                {(profile?.full_name || profile?.email || 'A')[0].toUpperCase()}
              </span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-xs font-bold text-ink hover:bg-sand-50 lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {visibleGroups.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-8 text-center">
              <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-warning" />
              <h2 className="text-lg font-bold text-ink">No Permitted Admin Modules</h2>
              <p className="mt-1 text-sm text-stone-700">
                Your role does not currently grant access to any Phase 1 admin modules.
              </p>
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}
