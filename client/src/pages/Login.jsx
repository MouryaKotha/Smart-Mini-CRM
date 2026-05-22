import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, ArrowRight, ShieldAlert, Sparkles } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const { login, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check if redirected due to session expiry
    if (location.search.includes('expired=true')) {
      setSessionExpired(true);
    }
    
    // Redirect if already authenticated
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate, location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSessionExpired(false);

    if (!email || !password) {
      setError('Please enter both your email address and password');
      return;
    }

    const result = await login(email, password);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message || 'Authentication failed. Please verify credentials.');
    }
  };

  // Helper to pre-fill credentials for demo / evaluation purposes
  const prefillCredentials = (role) => {
    if (role === 'admin') {
      setEmail('admin@smartcrm.com');
      setPassword('password123');
    } else {
      setEmail('john@smartcrm.com'); // Senior Agent Doe
      setPassword('password123');
    }
    setError('');
    setSessionExpired(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Branding Logo */}
        <div className="flex justify-center mb-6">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary-600 to-indigo-600 text-white font-black text-2xl shadow-xl shadow-primary-600/20">
            S
          </div>
        </div>
        <h2 className="text-center text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
          Sign in to your dashboard
        </h2>
        <p className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">
          Smart Mini Lead Distribution System
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="glass-panel p-8">
          {/* Notifications Alert Banner */}
          {error && (
            <div className="mb-5 p-4 rounded-xl bg-danger-50 dark:bg-danger-950/20 border border-danger-200/80 dark:border-danger-900/30 text-danger-600 dark:text-danger-400 text-sm flex items-start gap-2.5">
              <ShieldAlert size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {sessionExpired && (
            <div className="mb-5 p-4 rounded-xl bg-warning-50 dark:bg-warning-950/20 border border-warning-200/80 dark:border-warning-900/30 text-warning-600 dark:text-warning-400 text-sm flex items-start gap-2.5">
              <ShieldAlert size={18} className="mt-0.5 shrink-0" />
              <span>Your active session has expired. Please authenticate again.</span>
            </div>
          )}

          <form className="space-y-5 animate-fade-in" onSubmit={handleSubmit}>
            {/* Email Address Input */}
            <div>
              <label htmlFor="email" className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Work Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail size={16} />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="glass-input w-full pl-10"
                  placeholder="name@company.com"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <label htmlFor="password" className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Account Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock size={16} />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="glass-input w-full pl-10"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {/* Remember & Recovery Actions (Mock) */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4.5 w-4.5 rounded border-slate-300 dark:border-slate-800 text-primary-600 focus:ring-primary-500/25 cursor-pointer bg-white dark:bg-slate-900"
                />
                <label htmlFor="remember-me" className="ml-2 text-slate-500 dark:text-slate-400 cursor-pointer select-none">
                  Keep me signed in
                </label>
              </div>
              <a href="#" className="font-semibold text-primary-500 hover:text-primary-600 dark:hover:text-primary-400">
                Recover Credentials
              </a>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="glass-btn-primary w-full"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Enter CRM Workspace</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Quick Prefill Evaluation Panel */}
          <div className="mt-8 pt-6 border-t border-slate-200/60 dark:border-slate-800/60">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
              <Sparkles size={14} className="text-primary-400 animate-pulse" />
              <span>Developer Demo Fast Login</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => prefillCredentials('admin')}
                className="glass-btn-secondary py-2 px-3 text-xs flex flex-col items-center gap-1 bg-indigo-50/20 dark:bg-indigo-950/10 border-indigo-200/50 dark:border-indigo-900/30 hover:border-indigo-400 text-slate-700 dark:text-slate-200"
              >
                <span className="font-bold text-indigo-500">Super Admin</span>
                <span className="text-[10px] text-slate-400">Full Dashboard</span>
              </button>
              <button
                type="button"
                onClick={() => prefillCredentials('agent')}
                className="glass-btn-secondary py-2 px-3 text-xs flex flex-col items-center gap-1 bg-success-50/20 dark:bg-success-950/10 border-success-200/50 dark:border-success-900/30 hover:border-success-400 text-slate-700 dark:text-slate-200"
              >
                <span className="font-bold text-success-500">Sales Agent</span>
                <span className="text-[10px] text-slate-400">Assigned Leads Only</span>
              </button>
            </div>
          </div>
          
          {/* Link to Register */}
          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-primary-500 hover:text-primary-600 dark:hover:text-primary-400">
              Register now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
