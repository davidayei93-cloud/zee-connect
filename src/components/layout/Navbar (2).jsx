import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { markAllNotificationsRead, markNotificationRead } from '../../firebase/services';

export default function Navbar() {
  const { firebaseUser, userDoc, isAdmin, notifications, refreshNotifications } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const dashboardPath = isAdmin
    ? '/dashboard/admin'
    : userDoc?.role === 'organisation'
      ? '/dashboard/organisation'
      : userDoc?.role === 'mentor'
        ? '/dashboard/mentor'
        : userDoc?.role === 'talent'
          ? '/dashboard/talent'
          : '/onboarding';

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/opportunities', label: 'Explore Opportunities' },
    { to: '/mentors', label: 'Find Mentors' },
    { to: '/organisations', label: 'Organisations' },
    { to: '/how-it-works', label: 'How It Works' },
  ];

  const handleNotifClick = async (n) => {
    setNotifOpen(false);
    if (!n.read) {
      await markNotificationRead(n.id);
      await refreshNotifications();
    }
    if (n.link) navigate(n.link);
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead(notifications);
    await refreshNotifications();
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E5EAF1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#172B45] whitespace-nowrap shrink-0"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="6" fill="#172B45" />
            <path d="M7.5 9.5H19.5L9.5 18.5H20.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="20" cy="9.5" r="2" fill="#2563EB" />
          </svg>
          <span>Zee Connect</span>
        </Link>

        {/* Zone 2: Primary navigation links */}
        <nav className="hidden lg:flex items-center gap-6">
          {navLinks.map((link) => {
            const active =
              link.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'text-[#172B45] border-[#2563EB]'
                    : 'text-[#687386] border-transparent hover:text-[#172033]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action / Auth controls */}
        <div className="hidden lg:flex items-center gap-4 shrink-0">
          {firebaseUser ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative p-2 text-[#687386] hover:text-[#172033] rounded-md hover:bg-[#F4F6FA] transition-colors"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded bg-[#2563EB] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E5EAF1] rounded-lg shadow-lg z-50">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[#E5EAF1]">
                      <span className="text-sm font-semibold text-[#172033]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAll}
                          className="text-xs font-medium text-[#2563EB] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#E5EAF1]">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-xs text-[#687386] text-center">No notifications yet.</p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleNotifClick(n)}
                            className={`w-full text-left px-4 py-3 hover:bg-[#F4F6FA] transition-colors ${
                              n.read ? 'bg-white' : 'bg-[#F4F6FA]/70'
                            }`}
                          >
                            <p className="text-xs font-semibold text-[#172033]">{n.title}</p>
                            <p className="text-xs text-[#687386] mt-0.5 line-clamp-2">{n.body}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
              <Link
                to={dashboardPath}
                className="px-4 py-2 text-sm font-medium text-white bg-[#172B45] rounded-md hover:bg-[#1e3a5f] transition-colors whitespace-nowrap shrink-0"
              >
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-[#172033] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-md hover:bg-[#1d4ed8] transition-colors whitespace-nowrap shrink-0"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
          className="lg:hidden p-2 text-[#172033] rounded-md hover:bg-[#F4F6FA]"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-[#E5EAF1] px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-[#172033] hover:text-[#2563EB]"
            >
              {link.label}
            </Link>
          ))}
          <Link
            to="/verify"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-[#172033] hover:text-[#2563EB]"
          >
            Verify Certificate
          </Link>
          <div className="pt-3 border-t border-[#E5EAF1] flex items-center gap-3">
            {firebaseUser ? (
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-2.5 text-sm font-medium text-white bg-[#172B45] rounded-md"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 text-sm font-medium text-[#172033] border border-[#E5EAF1] rounded-md"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 text-sm font-medium text-white bg-[#2563EB] rounded-md"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
