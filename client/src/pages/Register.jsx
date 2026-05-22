import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Lock, Sparkles, ShieldAlert, ArrowRight, BookOpen } from 'lucide-react';
import api from '../utils/api';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('agent'); // Default to Agent
  const [tier, setTier] = useState('Junior'); // Default to Junior
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  
  const { login, isAuthenticated, loading, showToast } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name || !email || !password) {
      setError('Please fill in all mandatory fields');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters in length');
      return;
    }

    try {
      const payload = {
        name,
        email,
        password,
        role,
        tier: role === 'agent' ? tier : 'Senior', // Admins default to Senior tier
      };

      const response = await api.post('/auth/register', payload);

      if (response.data.success) {
        setIsSuccess(true);
        showToast('Registration successful! Accessing workspace...', 'success');
        
        // Auto-login after registration
        const loginResult = await login(email, password);
        if (loginResult.success) {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      console.error('Registration error:', err);
      const msg = err.response?.data?.message || 'Registration failed. Please verify credentials.';
      setError(msg);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center mb-6">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary-600 to-indigo-600 text-white font-black text-2xl shadow-xl shadow-primary-600/20">
            S
          </div>
        </div>
        <h2 className="text-center text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
          Create system account
        </h2>
        <p className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">
          Join the automated lead routing workspace
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="glass-panel p-8">
          {error && (
            <div className="mb-5 p-4 rounded-xl bg-danger-50 dark:bg-danger-950/20 border border-danger-200/80 dark:border-danger-900/30 text-danger-600 dark:text-danger-400 text-sm flex items-start gap-2.5 animate-shake">
              <ShieldAlert size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            {/* Full Name */}
            <div>
              <label htmlFor="name" className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Full Display Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User size={16} />
                </div>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="glass-input w-full pl-10"
                  placeholder="e.g. Johnathan Doe"
                />
              </div>
            </div>

            {/* Email Address */}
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
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="glass-input w-full pl-10"
                  placeholder="name@company.com"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Create Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock size={16} />
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="glass-input w-full pl-10"
                  placeholder="Minimum 6 characters"
                />
              </div>
            </div>

            {/* Account Role Selector & Dynamic Tier */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="role" className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  System Role
                </label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="glass-input w-full cursor-pointer pr-8"
                >
                  <option value="agent">Sales Agent</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              {/* Experience Tier selection - Only shown for Agent Role */}
              <div className={role === 'agent' ? 'opacity-100 transition-opacity duration-300' : 'opacity-30 pointer-events-none'}>
                <label htmlFor="tier" className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Agent Seniority
                </label>
                <select
                  id="tier"
                  value={tier}
                  onChange={(e) => setTier(e.target.value)}
                  disabled={role !== 'agent'}
                  className="glass-input w-full cursor-pointer pr-8"
                >
                  <option value="Junior">Junior Agent</option>
                  <option value="Senior">Senior Agent</option>
                </select>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading || isSuccess}
                className="glass-btn-primary w-full"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Create Workspace Account</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Link to Login */}
          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary-500 hover:text-primary-600 dark:hover:text-primary-400">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
