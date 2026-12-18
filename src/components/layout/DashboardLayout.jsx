import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, X, Home } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { markAllNotificationsRead, markNotificationRead } from '../../firebase/services';

export default function DashboardLayout({
  title,
  roleLabel,
  navItems,
  activeTab,
  onTabChange,
  headerAction,
  children,
}) {
  const { firebaseUser, userDoc, notifications, refreshNotifications, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleNotifClick = async (n) => {
    setNotifOpen(false);
    if (!n.read) {
      await markNotificationRead(n.id);
      await refreshNotifications();
    }
    if (n.link) navigate(n.link);
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#E5EAF1]">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5EAF1]">
          <Link to="/" className="inline-flex items-center gap-2 text-base font-bold text-[#172B45]">
            <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect width="28" height="28" rx="6" fill="#172B45" />
              <path d="M7.5 9.5H19.5L9.5 18.5H20.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="20" cy="9.5" r="2" fill="#2563EB" />
            </svg>
            <span>Zee Connect</span>
          </Link>
        </div>

        <div className="px-4 py-3 border-b border-[#E5EAF1]">
          <p className="text-xs font-medium text-[#687386]">{roleLabel}</p>
          <p className="text-sm font-semibold text-[#172033] truncate mt-0.5">
            {userDoc?.displayName || firebaseUser?.displayName || firebaseUser?.email}
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors text-left ${
                  active
                    ? 'bg-[#172B45] text-white'
                    : 'text-[#687386] hover:bg-[#F4F6FA] hover:text-[#172033]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {Icon && <Icon className="w-4 h-4 shrink-0" />}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count > 0 && (
                  <span
                    className={`text-xs tabular-nums ${
                      active ? 'text-white/80' : 'text-[#687386]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E5EAF1] space-y-1">
          <Link
            to="/"
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#687386] hover:text-[#172033] hover:bg-[#F4F6FA] rounded-md"
          >
            <Home className="w-4 h-4" />
            <span>Public Site</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#687386] hover:text-red-600 hover:bg-red-50 rounded-md"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#172033]/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-[#E5EAF1] z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5EAF1]">
              <span className="text-base font-bold text-[#172B45]">Zee Connect</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-2 text-[#687386] rounded-md hover:bg-[#F4F6FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onTabChange(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-md text-left ${
                      active ? 'bg-[#172B45] text-white' : 'text-[#687386] hover:bg-[#F4F6FA]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {Icon && <Icon className="w-4 h-4 shrink-0" />}
                      <span>{item.label}</span>
                    </span>
                    {item.count > 0 && <span className="text-xs tabular-nums">{item.count}</span>}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#E5EAF1] space-y-1">
              <Link
                to="/"
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-[#687386] rounded-md"
              >
                <Home className="w-4 h-4" />
                <span>Public Site</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-red-600 rounded-md"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E5EAF1] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-[#172033] rounded-md hover:bg-[#F4F6FA]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#687386] truncate">
                {roleLabel} / <span className="text-[#172033] font-medium">{title}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerAction}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative p-2 text-[#687386] hover:text-[#172033] rounded-md hover:bg-[#F4F6FA]"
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
                        onClick={async () => {
                          await markAllNotificationsRead(notifications);
                          await refreshNotifications();
                        }}
                        className="text-xs font-medium text-[#2563EB] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E5EAF1]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[#687386] text-center">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotifClick(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-[#F4F6FA] ${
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
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
