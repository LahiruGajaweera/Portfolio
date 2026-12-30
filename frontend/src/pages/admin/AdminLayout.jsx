import { useEffect, useState } from 'react';
import { useNavigate, Outlet, NavLink } from 'react-router-dom';
import { SESSION_EXPIRED_EVENT, checkAuth, getMessages, logout } from '../../api';
import { ConfirmProvider } from '../../components/admin/ConfirmDialog';
import SessionExpired from '../../components/admin/SessionExpired';

export default function AdminLayout() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sessionExpired, setSessionExpired] = useState(false);

  const refreshUnread = () => {
    getMessages()
      .then((msgs) => {
        if (Array.isArray(msgs)) {
          setUnreadCount(msgs.filter((m) => !Boolean(m.is_read)).length);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    let active = true;
    checkAuth()
      .then((isLoggedIn) => {
        if (!active) return;
        if (!isLoggedIn) {
          navigate('/login', { replace: true });
        } else {
          setAuthChecked(true);
          refreshUnread();
        }
      })
      .catch(() => {
        if (active) navigate('/login', { replace: true });
      });

    const handleUpdated = () => refreshUnread();
    const handleExpired = () => setSessionExpired(true);
    window.addEventListener('messages-updated', handleUpdated);
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => {
      active = false;
      window.removeEventListener('messages-updated', handleUpdated);
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    };
  }, [navigate]);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-bg text-accent font-mono flex items-center justify-center text-sm">
        Checking session...
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `p-3 md:py-2 rounded text-sm transition-colors ${
      isActive ? 'bg-accent text-bg font-bold' : 'text-muted hover:bg-surface hover:text-text'
    }`;

  const renderNavItems = (onNavigate) => (
    <>
      <NavLink to="/admin" end className={navLinkClass} onClick={onNavigate}>
        Overview
      </NavLink>
      <NavLink to="/admin/projects" className={navLinkClass} onClick={onNavigate}>
        Projects
      </NavLink>
      <NavLink to="/admin/experience" className={navLinkClass} onClick={onNavigate}>
        Experience
      </NavLink>
      <NavLink to="/admin/education" className={navLinkClass} onClick={onNavigate}>
        Education
      </NavLink>
      <NavLink to="/admin/skills" className={navLinkClass} onClick={onNavigate}>
        Skills
      </NavLink>
      <NavLink to="/admin/certifications" className={navLinkClass} onClick={onNavigate}>
        Certifications
      </NavLink>
      <NavLink to="/admin/achievements" className={navLinkClass} onClick={onNavigate}>
        Achievements
      </NavLink>
      <NavLink to="/admin/timeline" className={navLinkClass} onClick={onNavigate}>
        Timeline
      </NavLink>
      <NavLink to="/admin/messages" className={navLinkClass} onClick={onNavigate}>
        <span className="flex items-center justify-between gap-2">
          <span>Messages</span>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow text-bg">
              {unreadCount}
            </span>
          )}
        </span>
      </NavLink>
      <NavLink to="/admin/settings" className={navLinkClass} onClick={onNavigate}>
        Settings
      </NavLink>
      <NavLink to="/admin/recycle-bin" className={navLinkClass} onClick={onNavigate}>
        Recycle Bin
      </NavLink>
    </>
  );

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden bg-bg text-text font-mono flex flex-col md:flex-row">
      {/* Mobile / Narrow Window Top Bar */}
      <header className="md:hidden sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-border px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg bg-surface border border-border text-accent hover:border-accent transition-colors shrink-0"
          >
            {menuOpen ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-accent truncate">Admin Panel</h1>
            <p className="text-[11px] text-muted truncate">$ ./dashboard</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="text-xs px-3 py-1.5 rounded bg-surface border border-border text-muted hover:text-accent hover:border-accent whitespace-nowrap shrink-0"
        >
          Site ↗
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-card border-r border-border flex flex-col justify-between h-full overflow-y-auto shadow-2xl">
            <div>
              <div className="p-5 border-b border-border flex items-center justify-between">
                <div>
                  <h1 className="text-lg font-bold text-accent">Admin Panel</h1>
                  <p className="text-xs text-muted mt-0.5">$ ./dashboard</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="text-muted hover:text-text p-1"
                >
                  ✕
                </button>
              </div>
              <nav className="p-4 flex flex-col gap-2">
                {renderNavItems(() => setMenuOpen(false))}
              </nav>
            </div>
            <div className="p-4 border-t border-border flex flex-col gap-2">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/');
                }}
                className="text-left p-3 text-sm text-muted hover:text-accent"
              >
                View Public Site ↗
              </button>
              <button onClick={handleLogout} className="text-left p-3 text-sm text-red hover:underline">
                $ ./logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:h-screen overflow-y-auto bg-card border-r border-border flex-col justify-between">
        <div>
          <div className="px-6 py-4 border-b border-border">
            <h1 className="text-xl font-bold text-accent">Admin Panel</h1>
            <p className="text-xs text-muted mt-1">$ ./dashboard</p>
          </div>
          <nav className="px-4 py-3 flex flex-col gap-0.5">
            {renderNavItems(undefined)}
          </nav>
        </div>

        <div className="px-4 py-2 border-t border-border flex flex-col">
          <button onClick={() => navigate('/')} className="text-left px-3 py-1.5 text-sm text-muted hover:text-accent">
            View Public Site ↗
          </button>
          <button onClick={handleLogout} className="text-left px-3 py-1.5 text-sm text-red hover:underline">
            $ ./logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 lg:p-10 md:overflow-y-auto md:h-screen">
        <ConfirmProvider>
          <Outlet />
        </ConfirmProvider>
      </main>

      {sessionExpired && (
        <SessionExpired
          onLoggedIn={() => {
            setSessionExpired(false);
            refreshUnread();
          }}
          onLeave={() => navigate('/')}
        />
      )}
    </div>
  );
}
