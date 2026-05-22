import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  UserPlus,
  Search,
  Filter,
  Trash2,
  Edit2,
  Mail,
  Award,
  ToggleLeft,
  ToggleRight,
  TrendingUp,
  UserCheck,
  UserX,
  X,
  Plus,
  Loader,
  AlertCircle
} from 'lucide-react';

const Agents = () => {
  const { showToast } = useAuth();
  const { refreshTrigger, setRefreshTrigger } = useSocket();
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    tier: 'Junior'
  });
  const [submitting, setSubmitting] = useState(false);

  // Delete Confirm Modal State
  const [agentToDelete, setAgentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch agents on mount and when socket triggers updates
  useEffect(() => {
    fetchAgents();
  }, [refreshTrigger]);

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const res = await api.get('/agents');
      if (res.data.success) {
        setAgents(res.data.agents);
      }
    } catch (err) {
      console.error('Error fetching agents:', err);
      showToast(err.response?.data?.message || 'Failed to fetch sales agents.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingAgent(null);
    setFormData({
      name: '',
      email: '',
      password: '',
      tier: 'Junior'
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (agent) => {
    setEditingAgent(agent);
    setFormData({
      name: agent.name,
      email: agent.email,
      password: '', // blank password when editing
      tier: agent.tier
    });
    setIsModalOpen(true);
  };

  const handleFormChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingAgent) {
        // Edit agent (Exclude password unless they are modifying credentials on other route)
        const updatePayload = {
          name: formData.name,
          email: formData.email,
          tier: formData.tier
        };
        const res = await api.put(`/agents/${editingAgent._id}`, updatePayload);
        if (res.data.success) {
          showToast(`Agent "${formData.name}" successfully updated.`, 'success');
          setIsModalOpen(false);
          setRefreshTrigger(prev => prev + 1);
        }
      } else {
        // Create new agent
        const res = await api.post('/agents', formData);
        if (res.data.success) {
          showToast(`Agent "${formData.name}" registered successfully!`, 'success');
          setIsModalOpen(false);
          setRefreshTrigger(prev => prev + 1);
        }
      }
    } catch (err) {
      console.error('Error submitting agent form:', err);
      showToast(err.response?.data?.message || 'Error occurred while saving agent.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (agent) => {
    try {
      const res = await api.put(`/agents/${agent._id}`, {
        isActive: !agent.isActive
      });
      if (res.data.success) {
        showToast(
          `Agent "${agent.name}" status updated to ${!agent.isActive ? 'Active' : 'Inactive'}.`,
          'success'
        );
        setRefreshTrigger(prev => prev + 1);
      }
    } catch (err) {
      console.error('Error toggling agent status:', err);
      showToast(err.response?.data?.message || 'Failed to update agent status.', 'danger');
    }
  };

  const handleDeleteClick = (agent) => {
    setAgentToDelete(agent);
  };

  const confirmDeleteAgent = async () => {
    if (!agentToDelete) return;
    setDeleting(true);
    try {
      const res = await api.delete(`/agents/${agentToDelete._id}`);
      if (res.data.success) {
        showToast(res.data.message || `Agent "${agentToDelete.name}" successfully deleted.`, 'success');
        setAgentToDelete(null);
        setRefreshTrigger(prev => prev + 1);
      }
    } catch (err) {
      console.error('Error deleting agent:', err);
      showToast(err.response?.data?.message || 'Error deleting sales agent.', 'danger');
    } finally {
      setDeleting(false);
    }
  };

  // Filters calculation
  const filteredAgents = agents.filter(agent => {
    const matchesSearch =
      agent.name.toLowerCase().includes(search.toLowerCase()) ||
      agent.email.toLowerCase().includes(search.toLowerCase());

    const matchesTier = tierFilter === 'All' || agent.tier === tierFilter;
    
    let matchesStatus = true;
    if (statusFilter === 'Active') matchesStatus = agent.isActive === true;
    if (statusFilter === 'Inactive') matchesStatus = agent.isActive === false;

    return matchesSearch && matchesTier && matchesStatus;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header section with glassmorphism */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 glass-panel">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 bg-clip-text text-transparent dark:from-primary-400 dark:to-indigo-400">
            Sales Agents Directory
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm sm:text-base">
            Configure agent seniority, manage workloads, and monitor automatic distribution statuses.
          </p>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="glass-btn-primary w-full sm:w-auto"
        >
          <Plus size={18} />
          <span>Add New Agent</span>
        </button>
      </div>

      {/* Filter and search actions bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search agents by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="glass-input pl-11 w-full"
          />
        </div>

        {/* Tier filter */}
        <div className="relative flex items-center">
          <Award className="absolute left-3.5 text-slate-400 pointer-events-none" size={18} />
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="glass-input pl-11 w-full appearance-none cursor-pointer"
          >
            <option value="All">All Seniority Levels</option>
            <option value="Senior">Senior Agents</option>
            <option value="Junior">Junior Agents</option>
          </select>
        </div>

        {/* Status filter */}
        <div className="relative flex items-center">
          <Filter className="absolute left-3.5 text-slate-400 pointer-events-none" size={18} />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="glass-input pl-11 w-full appearance-none cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Agents lists Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-panel p-6 pulse-skeleton space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-2/3" />
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                </div>
              </div>
              <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="space-y-2">
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredAgents.length === 0 ? (
        <div className="glass-panel p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
            <UserX size={28} />
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">No agents found</h3>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Try adjusting your filters or search terms to find matching sales agents.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAgents.map((agent) => {
            const initial = agent.name ? agent.name.charAt(0).toUpperCase() : 'A';
            const conversionRate = agent.conversionStats?.conversionRate || 0;
            const activeWorkload = agent.activeWorkload || 0;
            const isSenior = agent.tier === 'Senior';

            return (
              <div
                key={agent._id}
                className={`glass-panel p-6 flex flex-col justify-between transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 ${
                  agent.isActive 
                    ? 'border-l-4 border-l-primary-500' 
                    : 'border-l-4 border-l-slate-400 dark:border-l-slate-700 opacity-80'
                }`}
              >
                {/* Profile row */}
                <div>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className={`flex items-center justify-center w-12 h-12 rounded-full text-white font-bold text-lg shadow-md ${
                        isSenior 
                          ? 'bg-gradient-to-tr from-amber-500 to-indigo-600' 
                          : 'bg-gradient-to-tr from-teal-400 to-primary-600'
                      }`}>
                        {initial}
                      </div>
                      <div className="overflow-hidden">
                        <h3 className="font-bold text-slate-800 dark:text-slate-200 truncate flex items-center gap-1.5">
                          {agent.name}
                          {isSenior ? (
                            <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold bg-amber-500/10 text-amber-500 rounded border border-amber-500/20">
                              Sr
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold bg-teal-500/10 text-teal-500 rounded border border-teal-500/20">
                              Jr
                            </span>
                          )}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate flex items-center gap-1 mt-0.5">
                          <Mail size={12} className="text-slate-400" />
                          {agent.email}
                        </p>
                      </div>
                    </div>
                    {/* Status Toggler */}
                    <button
                      onClick={() => handleToggleStatus(agent)}
                      className={`p-1 rounded-lg transition-colors duration-200 ${
                        agent.isActive 
                          ? 'text-success-500 hover:text-success-600 hover:bg-success-500/10' 
                          : 'text-slate-400 hover:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                      title={agent.isActive ? "Deactivate Agent" : "Activate Agent"}
                    >
                      {agent.isActive ? (
                        <ToggleRight className="w-8 h-8" />
                      ) : (
                        <ToggleLeft className="w-8 h-8" />
                      )}
                    </button>
                  </div>

                  {/* Workload Indicator & Tier Badge */}
                  <div className="mt-4 grid grid-cols-2 gap-4 py-3 px-4 rounded-xl bg-slate-50/50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/40">
                    <div className="text-center sm:text-left">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                        Workload
                      </span>
                      <p className="font-extrabold text-base text-slate-700 dark:text-slate-300 mt-0.5 flex items-center justify-center sm:justify-start gap-1">
                        {activeWorkload}
                        <span className="text-xs font-normal text-slate-400">leads</span>
                      </p>
                    </div>
                    <div className="text-center sm:text-left border-l border-slate-200 dark:border-slate-800 pl-4">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                        Conversion
                      </span>
                      <p className="font-extrabold text-base text-slate-700 dark:text-slate-300 mt-0.5 flex items-center justify-center sm:justify-start gap-1">
                        {conversionRate}%
                        <TrendingUp size={14} className="text-success-500" />
                      </p>
                    </div>
                  </div>

                  {/* Conversion progress bar */}
                  <div className="mt-4 space-y-1">
                    <div className="flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span>Performance Funnel</span>
                      <span>{agent.conversionStats?.convertedCount || 0} / {agent.conversionStats?.totalAssignedCount || 0} converted</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-primary-500 to-indigo-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(conversionRate, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions row */}
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/50 flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-full ${
                    agent.isActive 
                      ? 'bg-success-50 dark:bg-success-950/20 text-success-600 dark:text-success-400' 
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${agent.isActive ? 'bg-success-500 animate-pulse' : 'bg-slate-400'}`} />
                    {agent.isActive ? 'Active Assignment' : 'Suspended'}
                  </span>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenEditModal(agent)}
                      className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-95"
                      title="Edit Agent Info"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(agent)}
                      className="p-2 rounded-xl text-danger-500 hover:text-danger-600 hover:bg-danger-500/10 transition-all active:scale-95"
                      title="Delete Agent"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE & EDIT AGENT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-md overflow-hidden relative shadow-2xl animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">
                {editingAgent ? `Edit Agent: ${editingAgent.name}` : 'Register New Sales Agent'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleFormChange}
                  placeholder="e.g. John Doe"
                  className="glass-input w-full"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleFormChange}
                  placeholder="e.g. john@smartcrm.com"
                  className="glass-input w-full"
                />
              </div>

              {/* Password field only shown/required on creation */}
              {!editingAgent && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                    Default Password
                  </label>
                  <input
                    type="password"
                    name="password"
                    required={!editingAgent}
                    value={formData.password}
                    onChange={handleFormChange}
                    placeholder="Min 6 characters"
                    className="glass-input w-full"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  Seniority Tier
                </label>
                <div className="grid grid-cols-2 gap-4 mt-1">
                  <label className={`flex items-center justify-center gap-2 p-3 rounded-xl border cursor-pointer font-semibold text-sm transition-all duration-200 ${
                    formData.tier === 'Junior'
                      ? 'bg-teal-500/10 border-teal-500 text-teal-600 dark:text-teal-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50/50 dark:hover:bg-slate-800/30'
                  }`}>
                    <input
                      type="radio"
                      name="tier"
                      value="Junior"
                      checked={formData.tier === 'Junior'}
                      onChange={handleFormChange}
                      className="sr-only"
                    />
                    <span>Junior Agent</span>
                  </label>
                  <label className={`flex items-center justify-center gap-2 p-3 rounded-xl border cursor-pointer font-semibold text-sm transition-all duration-200 ${
                    formData.tier === 'Senior'
                      ? 'bg-amber-500/10 border-amber-500 text-amber-600 dark:text-amber-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50/50 dark:hover:bg-slate-800/30'
                  }`}>
                    <input
                      type="radio"
                      name="tier"
                      value="Senior"
                      checked={formData.tier === 'Senior'}
                      onChange={handleFormChange}
                      className="sr-only"
                    />
                    <span>Senior Agent</span>
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/60 mt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="glass-btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="glass-btn-primary flex-1"
                >
                  {submitting ? (
                    <Loader className="animate-spin" size={16} />
                  ) : editingAgent ? (
                    'Save Changes'
                  ) : (
                    'Register Agent'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SAFELY DELETE CONFIRM MODAL */}
      {agentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-md overflow-hidden relative shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-start gap-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-danger-500/10 text-danger-500 shrink-0">
                <AlertCircle size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">
                  Delete Agent: {agentToDelete.name}?
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Are you sure you want to permanently delete this agent account? This action is irreversible.
                </p>
              </div>
            </div>

            {/* Warning block about automatic reassignment */}
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs leading-relaxed space-y-1.5">
              <span className="font-extrabold uppercase tracking-wide flex items-center gap-1">
                <Award size={14} /> Critical Lead Security Safeguard
              </span>
              <p>
                Deleting this agent will immediately release all of their{' '}
                <strong className="font-bold">{agentToDelete.activeWorkload || 0} active leads</strong>{' '}
                back to the system pool. They will be automatically redistributed in real-time to other active agents using the system's selected routing algorithm.
              </p>
            </div>

            <div className="flex gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/60">
              <button
                onClick={() => setAgentToDelete(null)}
                className="glass-btn-secondary flex-1"
                disabled={deleting}
              >
                No, Keep Agent
              </button>
              <button
                onClick={confirmDeleteAgent}
                className="bg-danger-600 hover:bg-danger-700 text-white rounded-xl py-2.5 px-5 font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 active:scale-95 flex-1"
                disabled={deleting}
              >
                {deleting ? (
                  <Loader className="animate-spin" size={16} />
                ) : (
                  'Yes, Delete Agent'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Agents;
