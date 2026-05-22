import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAuth } from '../context/AuthContext';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { toast, setToast } = useAuth();

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const getToastStyles = (type) => {
    switch (type) {
      case 'success':
        return {
          icon: CheckCircle2,
          color: 'text-success-500 border-success-200/80 bg-white/90 dark:bg-slate-900/90 dark:border-success-800/20',
          indicator: 'bg-success-500',
        };
      case 'danger':
        return {
          icon: AlertCircle,
          color: 'text-danger-500 border-danger-200/80 bg-white/90 dark:bg-slate-900/90 dark:border-danger-800/20',
          indicator: 'bg-danger-500',
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          color: 'text-warning-500 border-warning-200/80 bg-white/90 dark:bg-slate-900/90 dark:border-warning-800/20',
          indicator: 'bg-warning-500',
        };
      case 'info':
      default:
        return {
          icon: Info,
          color: 'text-primary-500 border-primary-200/80 bg-white/90 dark:bg-slate-900/90 dark:border-primary-800/20',
          indicator: 'bg-primary-500',
        };
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden transition-colors duration-300">
      {/* Dynamic Navigation Panels */}
      <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} />

      {/* Main Viewport */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Sticky Header Actions */}
        <Header toggleSidebar={toggleSidebar} />

        {/* Scrollable Workspace Container */}
        <main className="flex-1 overflow-y-auto bg-slate-50/50 dark:bg-slate-950/40 p-4 sm:p-6 transition-all duration-300">
          <Outlet />
        </main>
      </div>

      {/* Global Glassmorphic Toast Notification Alert Box */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 max-w-sm w-full animate-slide-in px-4 xs:px-0">
          <div className={`glass-panel border-l-4 shadow-2xl flex items-start gap-3.5 p-4 relative ${getToastStyles(toast.type).color} pr-9 overflow-hidden`}>
            {/* Top Indicator Bar */}
            <div className={`absolute top-0 inset-x-0 h-1 ${getToastStyles(toast.type).indicator}`}></div>
            
            {/* Icon representation */}
            {React.createElement(getToastStyles(toast.type).icon, {
              size: 20,
              className: 'mt-0.5 shrink-0',
            })}

            {/* Content text */}
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-200 leading-snug">
              {toast.message}
            </div>

            {/* Manual close anchor */}
            <button
              onClick={() => setToast(null)}
              className="absolute top-3.5 right-3 p-0.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
