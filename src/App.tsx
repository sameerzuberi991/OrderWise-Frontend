import { useLayoutEffect, useRef } from 'react';
import { Routes, Route, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { roleHome, useAuth } from './auth';
import Distributor from './pages/Distributor';
import DistributorChats from './pages/DistributorChats';
import Insights from './pages/Insights';
import Inventory from './pages/Inventory';
import Retailers from './pages/Retailers';
import TraceExplorer from './pages/TraceExplorer';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ChatPage from './pages/retailer/ChatPage';
import RetailerHome from './pages/retailer/RetailerHome';
import InvoiceDetailPage from './pages/retailer/invoices/InvoiceDetailPage';
import InvoicesPage from './pages/retailer/invoices/InvoicesPage';
import { BrandMark, Icon, SessionLoading } from './components/ui';
import type { IconName } from './components/ui';
import type { Role } from './types';

interface Tab {
  to: string;
  label: string;
  icon: IconName;
  /** Shorter label for the phone tab bar. */
  short?: string;
  /** Match the path exactly (for a section's index route). */
  end?: boolean;
}

// Each role sees only its own tabs.
const TABS: Record<Role, Tab[]> = {
  retailer: [
    { to: '/retailer', label: 'Home', icon: 'store', end: true },
    { to: '/retailer/chat', label: 'Chat', icon: 'chat' },
    { to: '/retailer/invoices', label: 'Invoices', icon: 'receipt' },
  ],
  distributor: [
    { to: '/distributor', label: 'Orders', icon: 'truck', end: true },
    { to: '/distributor/chats', label: 'Chats', icon: 'chats' },
    { to: '/distributor/inventory', label: 'Inventory', short: 'Stock', icon: 'box' },
    { to: '/distributor/retailers', label: 'Khata', icon: 'book' },
    { to: '/distributor/insights', label: 'Insights', icon: 'chart' },
    { to: '/distributor/traces', label: 'Traces', icon: 'trace' },
  ],
};

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route element={<RequireAuth />}>
        <Route path="/" element={<RoleHome />} />

        <Route path="/retailer" element={<RequireRole role="retailer" />}>
          <Route index element={<RetailerHome />} />
          <Route path="chat/:distributorId?" element={<ChatPage />} />
          <Route path="invoices" element={<InvoicesPage />} />
          <Route path="invoices/:id" element={<InvoiceDetailPage />} />
        </Route>

        <Route path="/distributor" element={<RequireRole role="distributor" />}>
          <Route index element={<Distributor />} />
          <Route path="chats/:kind?/:id?" element={<DistributorChats />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="retailers" element={<Retailers />} />
          <Route path="insights" element={<Insights />} />
          <Route path="traces" element={<TraceExplorer />} />
        </Route>

        {/* Old prototype URLs (/inventory, /brand) and anything unknown. */}
        <Route path="*" element={<RoleHome />} />
      </Route>
    </Routes>
  );
}

/** Gate for everything behind login; renders the app shell around the page. */
function RequireAuth() {
  const { user, loading } = useAuth();
  if (loading) return <SessionLoading />;
  if (!user) return <Navigate to="/login" replace />;
  return <Shell />;
}

/** Gate for one role's area; the other role is sent to its own home. */
function RequireRole({ role }: { role: Role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={roleHome(user.role)} replace />;
  return <Outlet />;
}

function RoleHome() {
  const { user } = useAuth();
  return <Navigate to={user ? roleHome(user.role) : '/login'} replace />;
}

/**
 * Publishes how much of the screen the shell's own bars take (top bar + bottom tab bar on
 * phones, nothing beside the sidebar on desktop) as --shell-header, so a page can fill the
 * rest (the chat does) without guessing; and the bottom bar alone as --bottom-nav, so page
 * content is never hidden behind it.
 */
function useShellChrome() {
  const top = useRef<HTMLElement>(null);
  const bottom = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const root = document.documentElement.style;
    const publish = () => {
      const t = top.current?.offsetHeight ?? 0;
      const b = bottom.current?.offsetHeight ?? 0;
      root.setProperty('--shell-header', `${t + b}px`);
      root.setProperty('--bottom-nav', `${b}px`);
    };
    publish();
    const observer = new ResizeObserver(publish);
    if (top.current) observer.observe(top.current);
    if (bottom.current) observer.observe(bottom.current);
    window.addEventListener('resize', publish);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', publish);
    };
  }, []);
  return { top, bottom };
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

function Shell() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const chrome = useShellChrome();
  if (!user) return null;
  const tabs = TABS[user.role];
  // On a phone an open chat takes the whole screen, like a messaging app; its own header has Back.
  const immersive = /^\/(retailer\/chat|distributor\/chats)\/.+/.test(pathname);
  // Re-run the entrance only when the tab changes, not when a chat or filter inside it does.
  const section = pathname.split('/').slice(0, 3).join('/');

  return (
    <div className="min-h-[100dvh] bg-paper text-ink lg:pl-[264px]">
      <a
        href="#main"
        className="sr-only z-[60] rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      {/* Desktop: the sidebar. */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col bg-rail text-rail-text lg:flex">
        <div className="flex h-20 items-center px-6">
          <BrandMark onDark />
        </div>
        <div className="px-6 pb-3 text-[12px] font-medium text-rail-text/70">
          {user.role === 'retailer' ? 'Shop' : 'Distributor'} workspace
        </div>
        <nav aria-label="Sidebar" className="flex-1 space-y-1 overflow-y-auto px-3">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                `press group relative flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-[14.5px] font-medium ${
                  isActive ? 'bg-white/[0.08] text-white' : 'text-rail-text hover:bg-white/[0.04] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-bright transition-all duration-300 ${
                      isActive ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0'
                    }`}
                  />
                  <Icon
                    name={t.icon}
                    className={`h-5 w-5 shrink-0 transition-colors ${isActive ? 'text-brand-bright' : 'text-rail-text/80 group-hover:text-white'}`}
                  />
                  {t.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="m-3 rounded-2xl bg-rail-soft p-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-[14px] font-semibold text-white">
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[14px] font-medium text-white">{user.name}</div>
              <div className="mt-0.5 text-[12px] capitalize text-rail-text">{user.role}</div>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
              className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-rail-text hover:bg-white/[0.08] hover:text-white"
            >
              <Icon name="logout" className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Phones and tablets: a slim top bar... */}
      <header
        ref={chrome.top}
        className={`${immersive ? 'hidden md:flex' : 'flex'} sticky top-0 z-40 h-14 items-center justify-between gap-3 border-b border-line bg-paper/85 px-4 backdrop-blur-md sm:px-6 lg:hidden`}
      >
        <BrandMark />
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="hidden max-w-[14rem] truncate text-[13px] font-medium text-ink-soft sm:block">{user.name}</span>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-tint text-[12px] font-semibold text-brand-deep"
          >
            {initials(user.name)}
          </span>
          <button
            type="button"
            onClick={logout}
            aria-label="Log out"
            className="press flex h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-sunken hover:text-ink"
          >
            <Icon name="logout" className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main id="main" key={section} className="page-enter pb-[var(--bottom-nav,0px)] lg:pb-0">
        <Outlet />
      </main>

      {/* ...and a tab bar at the bottom, in thumb reach. */}
      <nav
        ref={chrome.bottom}
        aria-label="Tabs"
        className={`${immersive ? 'hidden md:grid' : 'grid'} safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/92 backdrop-blur-md lg:hidden`}
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      >
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `group flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors ${
                isActive ? 'text-brand-deep' : 'text-muted hover:text-ink-soft'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-all duration-300 ${
                    isActive ? 'bg-brand-tint' : 'bg-transparent group-active:bg-sunken'
                  }`}
                >
                  <Icon name={t.icon} className={`h-5 w-5 transition-transform duration-300 ${isActive ? 'scale-110' : ''}`} />
                </span>
                <span className="max-w-full truncate">{t.short ?? t.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
