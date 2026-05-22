import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  User, Mail, Shield, Award, TrendingUp, Loader, Key, Database,
  Edit3, Save, X, CheckCircle, Eye, EyeOff, Lock
} from 'lucide-react';

const Profile = () => {
  const { user: authUser, showToast, updateLocalUser } = useAuth();
  const { refreshTrigger } = useSocket();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Edit states
  const [editingName, setEditingName] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => { fetchProfile(); }, [refreshTrigger]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await api.get('/auth/profile');
      if (res.data.success) {
        setProfile(res.data.user);
        setNameInput(res.data.user.name);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      showToast('Failed to load profile details.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveName = async () => {
    if (!nameInput.trim() || nameInput.trim() === profile.name) {
      setEditingName(false);
      return;
    }
    setSaving(true);
    try {
      const res = await api.put('/auth/profile', { name: nameInput.trim() });
      if (res.data.success) {
        setProfile(res.data.user);
        updateLocalUser(res.data.user);
        showToast('Display name updated successfully.', 'success');
        setEditingName(false);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update name.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('Please fill in all password fields.', 'warning');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'danger');
      return;
    }
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const res = await api.put('/auth/profile', { currentPassword, newPassword });
      if (res.data.success) {
        showToast('Password changed successfully.', 'success');
        setEditingPassword(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to change password.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const cancelName = () => {
    setNameInput(profile?.name || '');
    setEditingName(false);
  };

  const cancelPassword = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setEditingPassword(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-4">
        <Loader className="animate-spin text-primary-500 w-10 h-10" />
        <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Loading profile...</p>
      </div>
    );
  }

  const userRole = profile?.role || authUser?.role;
  const isAgent = userRole === 'agent';
  const initial = profile?.name ? profile.name.charAt(0).toUpperCase() : 'U';

  const totalAssigned = profile?.conversionStats?.totalAssignedCount || 0;
  const converted = profile?.conversionStats?.convertedCount || 0;
  const rate = totalAssigned > 0 ? Math.round((converted / totalAssigned) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Profile Header Card */}
      <div className="p-6 glass-panel flex flex-col sm:flex-row items-center gap-5">
        <div className={`flex items-center justify-center w-20 h-20 rounded-full text-white font-extrabold text-3xl shadow-lg shrink-0 ${
          isAgent && profile?.tier === 'Senior'
            ? 'bg-gradient-to-tr from-amber-500 to-indigo-600'
            : 'bg-gradient-to-tr from-teal-400 to-primary-600'
        }`}>
          {initial}
        </div>
        <div className="text-center sm:text-left overflow-hidden flex-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
            {profile?.name}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1 flex flex-wrap justify-center sm:justify-start items-center gap-2">
            <span className="flex items-center gap-1">
              <Mail size={14} />
              {profile?.email}
            </span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
              userRole === 'admin'
                ? 'bg-indigo-500/10 text-indigo-500 border border-indigo-500/20'
                : 'bg-teal-500/10 text-teal-500 border border-teal-500/20'
            }`}>
              <Shield size={12} />
              {userRole}
            </span>
            {isAgent && (
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                profile?.tier === 'Senior'
                  ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                  : 'bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
              }`}>
                <Award size={12} />
                {profile?.tier} Agent
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Account settings */}
        <div className="md:col-span-2 space-y-5">

          {/* Edit Display Name */}
          <div className="glass-panel p-6 space-y-4">
            <h2 className="font-extrabold text-base text-slate-800 dark:text-slate-200 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <span className="flex items-center gap-2">
                <User size={17} className="text-primary-500" />
                Display Name
              </span>
              {!editingName && (
                <button
                  onClick={() => setEditingName(true)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-primary-500 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
                >
                  <Edit3 size={13} /> Edit
                </button>
              )}
            </h2>

            {editingName ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={nameInput}
                  onChange={e => setNameInput(e.target.value)}
                  className="glass-input w-full"
                  placeholder="Enter your full name"
                  autoFocus
                  onKeyDown={e => { if (e.key === 'Enter') handleSaveName(); if (e.key === 'Escape') cancelName(); }}
                />
                <div className="flex gap-2">
                  <button onClick={handleSaveName} disabled={saving} className="glass-btn-primary text-sm py-2 px-4">
                    {saving ? <Loader size={14} className="animate-spin" /> : <><Save size={14} /> Save</>}
                  </button>
                  <button onClick={cancelName} className="glass-btn-secondary text-sm py-2 px-4">
                    <X size={14} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/50 px-4 py-3 rounded-xl">
                {profile?.name}
              </p>
            )}
          </div>

          {/* Account Info (read-only) */}
          <div className="glass-panel p-6 space-y-4">
            <h2 className="font-extrabold text-base text-slate-800 dark:text-slate-200 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <Database size={17} className="text-primary-500" />
              Account Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email Address</span>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/50 px-4 py-3 rounded-xl truncate">
                  {profile?.email}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">System Role</span>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/50 px-4 py-3 rounded-xl capitalize">
                  {userRole}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Routing Status</span>
                <div className="flex items-center gap-2 bg-slate-50/50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/50 px-4 py-3 rounded-xl">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${profile?.isActive ? 'bg-success-500 animate-pulse' : 'bg-slate-400'}`} />
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {profile?.isActive ? 'Active & Ready' : 'Deactivated'}
                  </span>
                </div>
              </div>
              {isAgent && (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Seniority Tier</span>
                  <div className="flex items-center gap-2 bg-slate-50/50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/50 px-4 py-3 rounded-xl">
                    <Award size={15} className={profile?.tier === 'Senior' ? 'text-amber-500' : 'text-teal-500'} />
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{profile?.tier} Representative</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Change Password */}
          <div className="glass-panel p-6 space-y-4">
            <h2 className="font-extrabold text-base text-slate-800 dark:text-slate-200 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <span className="flex items-center gap-2">
                <Key size={17} className="text-primary-500" />
                Change Password
              </span>
              {!editingPassword && (
                <button
                  onClick={() => setEditingPassword(true)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-primary-500 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
                >
                  <Lock size={13} /> Change
                </button>
              )}
            </h2>

            {editingPassword ? (
              <div className="space-y-3">
                {/* Current Password */}
                <div className="relative">
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    className="glass-input w-full pr-10"
                    placeholder="Current password"
                    autoFocus
                  />
                  <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                    {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {/* New Password */}
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className="glass-input w-full pr-10"
                    placeholder="New password (min 6 chars)"
                  />
                  <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {/* Confirm Password */}
                <div className="relative">
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    className={`glass-input w-full ${confirmPassword && confirmPassword !== newPassword ? 'border-danger-400 focus:border-danger-400' : ''}`}
                    placeholder="Confirm new password"
                  />
                  {confirmPassword && confirmPassword === newPassword && (
                    <CheckCircle size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-success-500" />
                  )}
                </div>

                <div className="flex gap-2">
                  <button onClick={handleSavePassword} disabled={saving} className="glass-btn-primary text-sm py-2 px-4">
                    {saving ? <Loader size={14} className="animate-spin" /> : <><Save size={14} /> Update Password</>}
                  </button>
                  <button onClick={cancelPassword} className="glass-btn-secondary text-sm py-2 px-4">
                    <X size={14} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
                Click "Change" to update your login password. You'll need your current password to verify your identity.
              </p>
            )}
          </div>
        </div>

        {/* Right: Performance KPIs */}
        <div>
          <div className="glass-panel p-6 space-y-5 h-full">
            <h2 className="font-extrabold text-base text-slate-800 dark:text-slate-200 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3">
              <TrendingUp size={17} className="text-primary-500" />
              Performance KPIs
            </h2>

            {/* Conversion Rate Ring */}
            <div className="flex flex-col items-center justify-center py-4">
              <div className="relative w-28 h-28 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 112 112">
                  <circle cx="56" cy="56" r="46" stroke="rgba(99,102,241,0.08)" strokeWidth="8" fill="transparent" />
                  <circle
                    cx="56" cy="56" r="46"
                    stroke="url(#profileGrad)"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={2 * Math.PI * 46}
                    strokeDashoffset={2 * Math.PI * 46 * (1 - rate / 100)}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                  />
                  <defs>
                    <linearGradient id="profileGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#10b981" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute text-center">
                  <span className="font-extrabold text-2xl text-slate-800 dark:text-slate-100">{rate}%</span>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider mt-0.5">Won Ratio</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="text-center bg-slate-50/50 dark:bg-slate-800/20 p-3 rounded-xl border border-slate-100 dark:border-slate-800/50">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Assigned</span>
                <p className="font-extrabold text-xl mt-1 text-slate-700 dark:text-slate-200">{totalAssigned}</p>
              </div>
              <div className="text-center bg-slate-50/50 dark:bg-slate-800/20 p-3 rounded-xl border border-slate-100 dark:border-slate-800/50">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Won</span>
                <p className="font-extrabold text-xl mt-1 text-success-600 dark:text-success-400">{converted}</p>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 font-medium text-center pt-2 border-t border-slate-100 dark:border-slate-800/60">
              {isAgent
                ? 'Workload is managed dynamically by the distribution engine.'
                : 'Admins have full control over system assignment rules.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
