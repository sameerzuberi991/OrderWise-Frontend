import { useLayoutEffect, useRef } from 'react';
import { Routes, Route, NavLink, Navigate, Outlet } from 'react-router-dom';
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
    { to: '/distributor/inventory', label: 'Inventory', icon: 'box' },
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

/** Publishes the header's real height as --shell-header, so a page can fill the rest of
 *  the screen (the chat does) without guessing it; it changes with width and wrapping. */
function useShellHeaderHeight() {
  const header = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = header.current;
    if (!el) return;
    const publish = () => document.documentElement.style.setProperty('--shell-header', `${el.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return header;
}

function Shell() {
  const { user, logout } = useAuth();
  const header = useShellHeaderHeight();
  if (!user) return null;
  const tabs = TABS[user.role];

  return (
    <div className="min-h-[100dvh] bg-paper text-ink">
      <header ref={header} className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3.5 sm:gap-6 sm:px-8">
          <div className="flex items-center gap-4">
            <BrandMark />
            <span className="hidden h-4 w-px bg-line-strong 2xl:block" />
            <span className="hidden whitespace-nowrap text-[13px] text-muted 2xl:block">
              Supply chain, ordered by chat
            </span>
          </div>

          <nav className="flex items-center gap-1">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                aria-label={t.label}
                className={({ isActive }) =>
                  `group relative flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors ${
                    isActive ? 'text-ink' : 'text-muted hover:text-ink-soft'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon name={t.icon} className="h-[18px] w-[18px]" />
                    <span className={`hidden ${tabs.length > 5 ? 'xl:inline' : 'sm:inline'}`}>{t.label}</span>
                    <span
                      className={`absolute inset-x-2 -bottom-[15px] h-0.5 rounded-full transition-all duration-300 ${
                        isActive ? 'bg-brand opacity-100' : 'bg-ink opacity-0 group-hover:opacity-20'
                      }`}
                    />
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex min-w-0 items-center gap-3">
            <div className="hidden min-w-0 text-right leading-tight xl:block">
              <div className="max-w-[11rem] truncate text-[13px] font-medium text-ink">{user.name}</div>
              <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                {user.role}
              </div>
            </div>
            <span className="hidden h-4 w-px bg-line-strong xl:block" />
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-muted transition-colors hover:bg-line/60 hover:text-ink"
            >
              <Icon name="logout" className="h-[18px] w-[18px]" />
              <span className="sr-only sm:not-sr-only">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
