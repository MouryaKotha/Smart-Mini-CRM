import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Link } from 'react-router-dom';
import { Sun, Moon, Bell, Radio, Menu, X, CheckCircle2, Activity, User as UserIcon, LogOut } from 'lucide-react';

const Header = ({ toggleSidebar }) => {
  const { user, isDark, toggleTheme, logout } = useAuth();
  const { isConnected, notifications = [] } = useSocket();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unread = notifications.filter(n => !n.read).length;

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between px-4 sm:px-6 transition-colors duration-300">
      {/* Left — Mobile sidebar toggle + breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 lg:hidden transition-all active:scale-95"
        >
          <Menu size={20} />
        </button>

        <div className="hidden sm:block">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Smart Mini CRM</p>
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
            Welcome back, <span className="text-primary-600 dark:text-primary-400">{user?.name?.split(' ')[0]}</span>
          </h2>
        </div>
      </div>

      {/* Right — Controls */}
      <div className="flex items-center gap-2">
        {/* Realtime status pill */}
        <div className={`hidden xs:flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all duration-300 ${
          isConnected
            ? 'bg-success-50/80 dark:bg-success-950/20 text-success-600 dark:text-success-400 border-success-200/80 dark:border-success-800/30'
            : 'bg-warning-50/80 dark:bg-warning-950/20 text-warning-600 dark:text-warning-400 border-warning-200/80 dark:border-warning-800/30'
        }`}>
          <Radio size={12} className={isConnected ? 'animate-pulse' : ''} />
          <span>{isConnected ? 'Live' : 'Offline'}</span>
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-95"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? <Sun size={18} className="text-amber-500" /> : <Moon size={18} className="text-indigo-500" />}
        </button>

        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => { setShowNotifications(!showNotifications); setShowUserMenu(false); }}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-95 relative"
          >
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-danger-500 ring-2 ring-white dark:ring-slate-900 flex items-center justify-center text-[8px] text-white font-bold">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>

          {/* Notifications dropdown */}
          {showNotifications && (
            <div className="absolute right-0 top-full mt-2 w-80 glass-panel shadow-xl border border-slate-200/80 dark:border-slate-800/60 z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800/60">
                <h3 className="font-bold text-sm text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <Activity size={15} className="text-primary-500" />
                  Live Notifications
                </h3>
                <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                  <X size={14} />
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                    <Bell size={28} className="mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                    No notifications yet
                  </div>
                ) : (
                  notifications.map((n, i) => (
                    <div key={i} className={`px-4 py-3 border-b border-slate-50 dark:border-slate-800/40 last:border-0 ${!n.read ? 'bg-primary-50/50 dark:bg-primary-950/10' : ''}`}>
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 size={14} className="text-primary-500 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">{n.time}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-1" />

        {/* User avatar + dropdown menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => { setShowUserMenu(!showUserMenu); setShowNotifications(false); }}
            className="flex items-center gap-2 pl-1 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 pr-2 py-1 transition-all"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary-500 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-md shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="hidden md:block text-left leading-none">
              <p className="font-semibold text-xs text-slate-700 dark:text-slate-200 truncate max-w-[100px]">{user?.name}</p>
              <span className="text-[10px] text-slate-400 capitalize">{user?.role}</span>
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-48 glass-panel shadow-xl border border-slate-200/80 dark:border-slate-800/60 z-50 overflow-hidden">
              <Link
                to="/profile"
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-3 px-4 py-3 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800/40"
              >
                <UserIcon size={15} className="text-slate-400" />
                View Profile
              </Link>
              <button
                onClick={() => { logout(); setShowUserMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-danger-600 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-950/20 transition-colors"
              >
                <LogOut size={15} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
