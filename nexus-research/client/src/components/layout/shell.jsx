import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard,
  Plus,
  Bookmark,
  Clock,
  ShieldCheck,
  FileDown,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  ExternalLink,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { MockBanner } from '../ui/kit';
import { UserAvatar } from '../ui/UserAvatar';
import { researchService } from '../../services/research.service';

export function LogoMark({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
      <circle cx="6" cy="6" r="1" fill="currentColor" />
      <circle cx="18" cy="6" r="1" fill="currentColor" />
      <circle cx="12" cy="18" r="1" fill="currentColor" />
      <path d="M7 7 L17 7 M11 11 L13 11 M13 13 L11 13 M7 17 L17 17" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function Sidebar({ mobileOpen = false, onCloseMobile = () => {} }) {
  const { user, logout } = useAuthStore();
  const nav = useNavigate();
  const loc = useLocation();

  const items = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/research', label: 'New research', icon: Plus },
    { to: '/library', label: 'Library', icon: Bookmark },
    { to: '/history', label: 'History', icon: Clock },
    { to: '/integrity', label: 'Integrity hub', icon: ShieldCheck },
    { to: '/exports', label: 'Exports', icon: FileDown },
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 shrink-0 p-6 flex flex-col justify-between h-full bg-surface border-r border-rule">
      <div>
        <div className="flex items-center justify-between mb-8">
          <Link
            to="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 font-display font-medium text-lg text-ink tracking-tight"
          >
            <LogoMark className="w-5 h-5 text-accent-text" />
            <span>Nexus Research</span>
          </Link>
          {mobileOpen && (
            <button
              onClick={onCloseMobile}
              className="md:hidden p-1 text-ink hover:opacity-75 focus-visible:outline-none"
              aria-label="Close menu"
            >
              <X size={20} strokeWidth={1.5} />
            </button>
          )}
        </div>

        <nav className="space-y-1">
          {items.map((i) => {
            const active = loc.pathname === i.to;
            const Icon = i.icon;
            return (
              <Link
                key={i.to}
                to={i.to}
                onClick={onCloseMobile}
                className={`flex items-center justify-between px-3.5 py-2.5 text-[14px] font-medium transition ${
                  active
                    ? 'border-l-2 border-accent bg-accent-wash text-accent-text pl-3 rounded-none'
                    : 'text-muted hover:text-body hover:bg-wash rounded-card'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon size={16} strokeWidth={1.5} className={active ? 'text-accent-text' : 'text-muted'} />
                  <span>{i.label}</span>
                </div>
                {active && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-6 border-t border-rule">
        <div className="flex items-center gap-3 mb-3">
          <UserAvatar name={user?.name || 'Researcher'} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-ink truncate">{user?.name || 'Researcher'}</div>
            <div className="text-xs text-muted capitalize truncate">{user?.role || 'Guest'}</div>
          </div>
        </div>
        <button
          onClick={() => {
            logout();
            onCloseMobile();
            nav('/auth');
          }}
          className="flex items-center gap-2 text-xs font-normal text-muted hover:text-ink transition"
        >
          <LogOut size={14} strokeWidth={1.5} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}

export function TopBar({ title, onOpenMobile, onOpenCommand, actions }) {
  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-rule bg-surface">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobile}
          className="md:hidden flex items-center gap-1.5 text-xs font-medium text-ink border border-rule rounded-pill px-3 py-1.5 hover:bg-wash transition"
        >
          <Menu size={14} strokeWidth={1.5} />
          <span>Menu</span>
        </button>
        <h1 className="font-display font-medium text-xl md:text-2xl text-ink tracking-tight">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        {onOpenCommand && (
          <button
            onClick={onOpenCommand}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-xs text-muted bg-paper border border-rule rounded-pill hover:border-rule-strong hover:text-ink transition"
            aria-label="Open command palette"
          >
            <Search size={13} className="text-muted" />
            <span>Search or jump to...</span>
            <kbd className="font-mono text-[10px] bg-surface px-1.5 py-0.5 rounded border border-rule text-body">
              ⌘K
            </kbd>
          </button>
        )}
        {actions}
      </div>
    </header>
  );
}

export function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSessions, setRecentSessions] = useState([]);
  const nav = useNavigate();
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      researchService
        .sessions({ limit: 3 })
        .then((d) => setRecentSessions(d?.sessions || []))
        .catch(() => {});
    } else {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const navItems = [
    { label: 'Dashboard', to: '/dashboard', hint: 'Workspace overview' },
    { label: 'New research', to: '/research', hint: 'Start agent synthesis' },
    { label: 'Library', to: '/library', hint: 'Saved literature bookmarks' },
    { label: 'History', to: '/history', hint: 'All past research sessions' },
    { label: 'Integrity hub', to: '/integrity', hint: 'Verify citations & DOIs' },
    { label: 'Exports', to: '/exports', hint: 'Markdown & BibTeX downloads' },
    { label: 'Profile', to: '/profile', hint: 'User preferences & role' },
    { label: 'Settings', to: '/settings', hint: 'Data sources & config' },
  ];

  const filteredNav = navItems.filter((i) =>
    i.label.toLowerCase().includes(query.toLowerCase())
  );

  const filteredSessions = recentSessions.filter((s) =>
    (s.query || '').toLowerCase().includes(query.toLowerCase())
  );

  const allItems = [
    ...filteredNav.map((n) => ({ ...n, type: 'nav' })),
    ...filteredSessions.map((s) => ({
      label: s.query,
      to: `/sessions/${s._id}`,
      hint: `${s.sources?.length || 0} sources`,
      type: 'session',
    })),
  ];

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, allItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + allItems.length) % Math.max(1, allItems.length));
    } else if (e.key === 'Enter' && allItems[selectedIndex]) {
      e.preventDefault();
      nav(allItems[selectedIndex].to);
      onClose();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-ink/20 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface border border-rule-strong rounded-card shadow-lg overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center px-4 py-3 border-b border-rule gap-2.5">
          <Search size={16} className="text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command or search sessions..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          <kbd className="text-[10px] font-mono text-muted bg-paper px-1.5 py-0.5 rounded border border-rule">
            ESC
          </kbd>
        </div>

        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {filteredNav.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-medium text-muted">Navigation</div>
              {filteredNav.map((item, idx) => {
                const isSelected = selectedIndex === idx;
                return (
                  <button
                    key={item.to}
                    onClick={() => {
                      nav(item.to);
                      onClose();
                    }}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full text-left px-2.5 py-2 rounded-card text-xs flex items-center justify-between transition ${
                      isSelected ? 'bg-accent-wash text-accent-text font-medium' : 'text-ink hover:bg-wash'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-[11px] text-muted">{item.hint}</span>
                  </button>
                );
              })}
            </div>
          )}

          {filteredSessions.length > 0 && (
            <div className="pt-2 border-t border-rule mt-1">
              <div className="px-2.5 py-1 text-[11px] font-medium text-muted">Recent sessions</div>
              {filteredSessions.map((session, sIdx) => {
                const totalIndex = filteredNav.length + sIdx;
                const isSelected = selectedIndex === totalIndex;
                return (
                  <button
                    key={session._id}
                    onClick={() => {
                      nav(`/sessions/${session._id}`);
                      onClose();
                    }}
                    onMouseEnter={() => setSelectedIndex(totalIndex)}
                    className={`w-full text-left px-2.5 py-2 rounded-card text-xs flex items-center justify-between transition ${
                      isSelected ? 'bg-accent-wash text-accent-text font-medium' : 'text-ink hover:bg-wash'
                    }`}
                  >
                    <span className="truncate pr-2">{session.query}</span>
                    <span className="text-[11px] text-muted shrink-0">
                      {session.sources?.length || 0} sources
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {allItems.length === 0 && (
            <div className="p-4 text-center text-xs text-muted">No results found for "{query}"</div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Toast({ message, type = 'info', onClose }) {
  const prefersReduced = useReducedMotion();
  if (!message) return null;
  const isError = type === 'error';

  return (
    <motion.div
      role="status"
      initial={prefersReduced ? false : { y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={prefersReduced ? false : { y: 8, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-card text-xs border shadow-sm ${
        isError
          ? 'bg-danger-wash text-danger-text border-danger-wash'
          : 'bg-surface text-ink border-rule'
      }`}
    >
      <span className="font-medium">{message}</span>
      {onClose && (
        <button onClick={onClose} className="text-muted hover:text-ink p-0.5 ml-1" aria-label="Close">
          <X size={12} />
        </button>
      )}
    </motion.div>
  );
}

export function AppShell({ title, actions, children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const prefersReduced = useReducedMotion();

  // Global Cmd+K keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-paper p-3 md:p-6 lg:p-8 relative overflow-hidden flex flex-col justify-center items-center">
      {/* Main Single Rounded Frame Container */}
      <div className="w-full max-w-[1380px] bg-surface rounded-frame border-[1.5px] border-ink overflow-hidden flex flex-col min-h-[88vh] relative z-10 shadow-sm">
        {/* Mock Data Banner */}
        <MockBanner />

        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          {/* Desktop Sidebar */}
          <div className="hidden md:block border-r border-rule">
            <Sidebar />
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div
              className="md:hidden fixed inset-0 z-50 bg-ink/20"
              onClick={() => setMobileMenuOpen(false)}
            >
              <div
                className="w-4/5 max-w-xs h-full bg-surface border-r-[1.5px] border-ink"
                onClick={(e) => e.stopPropagation()}
              >
                <Sidebar mobileOpen onCloseMobile={() => setMobileMenuOpen(false)} />
              </div>
            </div>
          )}

          {/* Main Area */}
          <div className="flex-1 flex flex-col min-w-0 bg-surface">
            <TopBar
              title={title}
              onOpenMobile={() => setMobileMenuOpen(true)}
              onOpenCommand={() => setCommandPaletteOpen(true)}
              actions={actions}
            />
            <main className="p-4 md:p-6 lg:p-8 flex-1 overflow-auto">
              <motion.div
                key={title}
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="h-full"
              >
                {children}
              </motion.div>
            </main>
          </div>
        </div>
      </div>

      {/* Command Palette Modal */}
      <CommandPalette open={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />
    </div>
  );
}
