import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  User,
  Settings,
  ScrollText,
  BarChart3,
  LogOut,
  Users2,
  Menu,
  X
} from 'lucide-react';

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const adminLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Leads', path: '/leads', icon: Users },
    { name: 'Agents', path: '/agents', icon: Users2 },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Activity Logs', path: '/logs', icon: ScrollText },
    { name: 'System Settings', path: '/settings', icon: Settings },
    { name: 'My Profile', path: '/profile', icon: User },
  ];

  const agentLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'My Leads', path: '/leads', icon: Users },
    { name: 'My Profile', path: '/profile', icon: User },
  ];

  const links = user?.role === 'admin' ? adminLinks : agentLinks;

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col w-64 bg-slate-900 border-r border-slate-800 text-slate-400 transition-transform duration-300 lg:translate-x-0 lg:static lg:h-screen ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header Branding */}
        <div className="flex items-center justify-between h-20 px-6 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-primary-500 to-indigo-600 text-white font-extrabold text-lg shadow-md shadow-primary-500/20">
              S
            </div>
            <span className="font-bold text-base text-slate-100 tracking-tight">
              Smart<span className="text-primary-400">Mini</span>CRM
            </span>
          </div>
          <button
            onClick={toggleSidebar}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* User Account Quick Overview */}
        <div className="px-6 py-6 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-11 h-11 rounded-full bg-gradient-to-tr from-primary-600 to-indigo-600 text-white font-bold text-lg shadow-inner">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="overflow-hidden">
              <h4 className="font-semibold text-sm text-slate-200 truncate">{user?.name}</h4>
              <p className="text-xs text-slate-500 capitalize flex items-center gap-1.5 mt-0.5">
                <span className={`w-2 h-2 rounded-full ${user?.role === 'admin' ? 'bg-indigo-500' : 'bg-success-500 animate-pulse'}`}></span>
                {user?.role} {user?.role === 'agent' ? `(${user?.tier || 'Junior'})` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={() => {
                  if (window.innerWidth < 1024) toggleSidebar();
                }}
                className={({ isActive }) =>
                  `flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group ${
                    isActive
                      ? 'bg-gradient-to-r from-primary-600 to-indigo-600 text-white shadow-md shadow-primary-600/10 scale-102 translate-x-1'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon size={19} className="transition-transform duration-200 group-hover:scale-110" />
                <span>{link.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer / Sign Out Button */}
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3.5 w-full px-4 py-3 rounded-xl text-sm font-semibold text-danger-400 hover:text-danger-300 hover:bg-danger-950/20 active:scale-98 transition-all duration-200"
          >
            <LogOut size={19} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
