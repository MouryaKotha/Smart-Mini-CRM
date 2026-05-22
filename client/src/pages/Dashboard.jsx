import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/api';
import {
  Users,
  Activity,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Settings,
  Radio,
  FilePlus,
  RefreshCw,
  Clock,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  Play,
  Zap,
  Sparkles
} from 'lucide-react';

const Dashboard = () => {
  const { user, showToast } = useAuth();
  const { refreshTrigger } = useSocket();
  const navigate = useNavigate();

  const [kpis, setKpis] = useState(null);
  const [agents, setAgents] = useState([]);
  const [logs, setLogs] = useState([]);
  const [recentLeads, setRecentLeads] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);

  const isAdmin = user?.role === 'admin';

  const fetchData = async () => {
    try {
      setRefreshing(true);
      
      // 1. Load Overview Metrics
      const overviewRes = await api.get('/analytics/overview');
      if (overviewRes.data.success) {
        setKpis(overviewRes.data.data);
      }

      if (isAdmin) {
        // 2. Load Agents roster for Admins
        const agentsRes = await api.get('/agents');
        if (agentsRes.data.success) {
          setAgents(agentsRes.data.agents.slice(0, 5)); // Show top 5
        }

        // 3. Load Recent Audit Logs for Admins
        const logsRes = await api.get('/logs?limit=8');
        if (logsRes.data.success) {
          setLogs(logsRes.data.logs);
        }

        // 4. Load System assignment configs
        const settingsRes = await api.get('/settings');
        if (settingsRes.data.success) {
          setSettings(settingsRes.data.settings);
        }
      } else {
        // Load recent assigned leads for Agents
        const leadsRes = await api.get('/leads?limit=5&sort=newest');
        if (leadsRes.data.success) {
          setRecentLeads(leadsRes.data.leads);
        }
      }
    } catch (error) {
      console.error('Dashboard loading error:', error);
      showToast('Error syncing workspace metrics. Retrying...', 'danger');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [isAdmin, refreshTrigger]);

  const handleRefresh = () => {
    fetchData();
  };

  const handleSimulateLead = async (priority) => {
    setSimulating(true);
    setSimulationResult(null);
    try {
      const mockLeadPool = {
        High: [
          { name: 'Tony Stark', email: 'tony@starkindustries.com', phone: '+1-310-0199', source: 'Enterprise VIP' },
          { name: 'Bruce Wayne', email: 'bruce@waynecorp.com', phone: '+1-202-0144', source: 'Direct Inbound' },
          { name: 'Diana Prince', email: 'diana@themyscira.org', phone: '+1-703-0188', source: 'Global Referral' }
        ],
        Medium: [
          { name: 'Peter Parker', email: 'peter@dailybugle.com', phone: '+1-718-0122', source: 'Pricing Page' },
          { name: 'Clark Kent', email: 'clark@dailyplanet.com', phone: '+1-202-0155', source: 'Google Ads' },
          { name: 'Wanda Maximoff', email: 'wanda@westview.gov', phone: '+1-201-0166', source: 'Organic search' }
        ],
        Low: [
          { name: 'Wade Wilson', email: 'pool@chimichanga.com', phone: '+1-904-0133', source: 'Chatbot Sync' },
          { name: 'Barry Allen', email: 'barry@ccpd.gov', phone: '+1-503-0177', source: 'Web Newsletter' },
          { name: 'Bruce Banner', email: 'banner@hulklabs.org', phone: '+1-505-0180', source: 'Blog Signup' }
        ]
      };

      const pool = mockLeadPool[priority];
      const selectedMock = pool[Math.floor(Math.random() * pool.length)];
      
      const timestamp = Date.now().toString().slice(-4);
      const emailWithTimestamp = selectedMock.email.replace('@', `_${timestamp}@`);

      const leadPayload = {
        name: selectedMock.name,
        email: emailWithTimestamp,
        phone: selectedMock.phone,
        source: selectedMock.source,
        priority: priority,
        notes: `Simulated via Dashboard Sandbox Widget on ${new Date().toLocaleTimeString()}`
      };

      const res = await api.post('/leads', leadPayload);
      if (res.data.success) {
        setSimulationResult(res.data.lead);
        showToast(`Simulation Success! Lead assigned to ${res.data.lead.assignedTo?.name || 'Queue'}.`, 'success');
        fetchData();
      }
    } catch (error) {
      console.error('Simulation error:', error);
      showToast(error.response?.data?.message || 'Error running lead simulation.', 'danger');
    } finally {
      setSimulating(false);
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'High':
        return 'bg-danger-50 text-danger-600 dark:bg-danger-950/20 dark:text-danger-400 border border-danger-200/50 dark:border-danger-900/30';
      case 'Medium':
        return 'bg-warning-50 text-warning-600 dark:bg-warning-950/20 dark:text-warning-400 border border-warning-200/50 dark:border-warning-900/30';
      case 'Low':
      default:
        return 'bg-primary-50 text-primary-600 dark:bg-primary-950/20 dark:text-primary-400 border border-primary-200/50 dark:border-primary-900/30';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Converted':
        return 'bg-success-100 text-success-700 dark:bg-success-950/40 dark:text-success-400';
      case 'Rejected':
        return 'bg-danger-100 text-danger-700 dark:bg-danger-950/40 dark:text-danger-400';
      case 'Interested':
        return 'bg-primary-100 text-primary-700 dark:bg-primary-950/40 dark:text-primary-400';
      case 'Contacted':
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
      case 'Assigned':
        return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400';
      case 'New':
      default:
        return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 pulse-skeleton">
        {/* Header Skeleton */}
        <div className="flex justify-between items-center h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-1/3"></div>
        {/* KPI Grid Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          ))}
        </div>
        {/* Body grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title & Fast Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">CRM Workspace Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Realtime performance diagnostics and lead assignment tracking
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="glass-btn-secondary py-2 px-3 flex items-center justify-center"
            title="Force refresh database metric"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            <span className="hidden xs:inline">Sync Data</span>
          </button>
          
          {isAdmin ? (
            <Link to="/leads?create=true" className="glass-btn-primary py-2 px-3 text-xs flex items-center gap-2">
              <FilePlus size={16} />
              <span>Create Lead</span>
            </Link>
          ) : (
            <Link to="/leads" className="glass-btn-primary py-2 px-3 text-xs flex items-center gap-2">
              <Users size={16} />
              <span>Process Leads</span>
            </Link>
          )}
        </div>
      </div>

      {/* KPI Counters Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* 1. Total Leads */}
        <div className="glass-panel p-6 flex items-center gap-5 hover:scale-[1.02] transition-transform duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary-500/10 rounded-full translate-x-8 -translate-y-8 group-hover:scale-110 transition-transform"></div>
          <div className="w-12 h-12 bg-primary-100 dark:bg-primary-950/30 text-primary-500 rounded-xl flex items-center justify-center">
            <Users size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total CRM Leads</p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{kpis?.totalLeads}</h3>
          </div>
        </div>

        {/* 2. Active Workload leads */}
        <div className="glass-panel p-6 flex items-center gap-5 hover:scale-[1.02] transition-transform duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full translate-x-8 -translate-y-8 group-hover:scale-110 transition-transform"></div>
          <div className="w-12 h-12 bg-amber-100 dark:bg-amber-950/30 text-amber-500 rounded-xl flex items-center justify-center">
            <Activity size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {isAdmin ? 'Active Pipelines' : 'My Active Workload'}
            </p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{kpis?.activeLeads}</h3>
          </div>
        </div>

        {/* 3. Converted Pipeline */}
        <div className="glass-panel p-6 flex items-center gap-5 hover:scale-[1.02] transition-transform duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-success-500/10 rounded-full translate-x-8 -translate-y-8 group-hover:scale-110 transition-transform"></div>
          <div className="w-12 h-12 bg-success-100 dark:bg-success-950/30 text-success-500 rounded-xl flex items-center justify-center">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Converted Leads</p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{kpis?.convertedLeads}</h3>
          </div>
        </div>

        {/* 4. Conversion Rate Ratio */}
        <div className="glass-panel p-6 flex items-center gap-5 hover:scale-[1.02] transition-transform duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full translate-x-8 -translate-y-8 group-hover:scale-110 transition-transform"></div>
          <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-950/30 text-indigo-500 rounded-xl flex items-center justify-center">
            <TrendingUp size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Conversion</p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{kpis?.conversionRate}%</h3>
          </div>
        </div>
      </div>

      {/* Conditional Dashboard Layout Structure depending on User Level */}
      {isAdmin ? (
        /* ================= ADMIN WORKSPACE DASHBOARD ================= */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Left Columns: Roster and Settings */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Lead Distribution Control Settings Panel */}
            {settings && (
              <div className="glass-panel p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-tr from-primary-600/5 to-indigo-600/5 rounded-bl-full"></div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                      <Settings size={18} className="text-primary-500" />
                      Active Distribution Engine Status
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      Lead dispatching is currently routing incoming records to agents in real-time.
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    {/* Method details indicator */}
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current Algorithm</p>
                      <p className="text-sm font-extrabold text-primary-600 dark:text-primary-400 mt-0.5 capitalize flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-primary-500 animate-ping"></span>
                        {settings.currentAlgorithm.replace('_', ' ').toLowerCase()}
                      </p>
                    </div>
                    
                    <Link
                      to="/settings"
                      className="glass-btn-secondary py-2 px-3.5 text-xs text-slate-700 flex items-center gap-1.5"
                    >
                      <span>Adjust Settings</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* Lead Distribution Sandbox Simulator */}
            <div className="glass-panel p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-br from-indigo-500/5 to-primary-500/5 rounded-bl-full"></div>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Play size={18} className="text-primary-500" />
                  Live Lead Assignment Sandbox Simulator
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Instantly trigger mock customer events with high, medium, or low priority to visually test the active distribution engine routing behavior in real-time.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                <button
                  onClick={() => handleSimulateLead('High')}
                  disabled={simulating}
                  className="relative group p-4 rounded-xl border border-danger-200/50 bg-danger-500/5 dark:bg-danger-500/10 hover:bg-danger-500/10 dark:hover:bg-danger-500/20 text-danger-700 dark:text-danger-400 font-semibold text-xs transition-all duration-200 flex flex-col items-center justify-center gap-2 hover:scale-[1.02] shadow-sm disabled:opacity-50"
                >
                  <span className="absolute top-2 right-2 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-danger-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-danger-500"></span>
                  </span>
                  <Zap size={18} className="text-danger-500" />
                  <span>High Priority Lead</span>
                  <span className="text-[9px] text-danger-500/80 font-normal">Fast-tracked to Seniors</span>
                </button>

                <button
                  onClick={() => handleSimulateLead('Medium')}
                  disabled={simulating}
                  className="p-4 rounded-xl border border-warning-200/50 bg-warning-500/5 dark:bg-warning-500/10 hover:bg-warning-500/10 dark:hover:bg-warning-500/20 text-warning-700 dark:text-warning-400 font-semibold text-xs transition-all duration-200 flex flex-col items-center justify-center gap-2 hover:scale-[1.02] shadow-sm disabled:opacity-50"
                >
                  <TrendingUp size={18} className="text-warning-500" />
                  <span>Medium Priority Lead</span>
                  <span className="text-[9px] text-warning-500/80 font-normal">Standard Routing</span>
                </button>

                <button
                  onClick={() => handleSimulateLead('Low')}
                  disabled={simulating}
                  className="p-4 rounded-xl border border-primary-200/50 bg-primary-500/5 dark:bg-primary-500/10 hover:bg-primary-500/10 dark:hover:bg-primary-500/20 text-primary-700 dark:text-primary-400 font-semibold text-xs transition-all duration-200 flex flex-col items-center justify-center gap-2 hover:scale-[1.02] shadow-sm disabled:opacity-50"
                >
                  <Sparkles size={18} className="text-primary-500" />
                  <span>Low Priority Lead</span>
                  <span className="text-[9px] text-primary-500/80 font-normal">Standard Routing</span>
                </button>
              </div>

              {simulationResult && (
                <div className="mt-4 p-3.5 rounded-xl border border-slate-100 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/40 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-700 dark:text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-success-500" />
                      Lead Simulated Successfully!
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">ID: {simulationResult._id.slice(-6)}</span>
                  </div>
                  <div className="mt-2 text-slate-600 dark:text-slate-400 flex flex-col gap-1">
                    <p>🎯 <strong className="text-slate-700 dark:text-slate-300">Customer:</strong> {simulationResult.name} ({simulationResult.email})</p>
                    <p>⚡ <strong className="text-slate-700 dark:text-slate-300">Source / Priority:</strong> {simulationResult.source} | {simulationResult.priority}</p>
                    <p>💼 <strong className="text-slate-700 dark:text-slate-300">Assigned Agent:</strong> {simulationResult.assignedTo ? (
                      <span className="text-primary-600 dark:text-primary-400 font-extrabold">{simulationResult.assignedTo.name} ({simulationResult.assignedTo.tier})</span>
                    ) : (
                      <span className="text-danger-500 font-extrabold">Unassigned (No Active Agents)</span>
                    )}</p>
                  </div>
                </div>
              )}
            </div>
            
            {/* Sales Agent Active Workload Leaderboard */}
            <div className="glass-panel p-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <UserCheck size={19} className="text-success-500" />
                    Agent Rosters & Active Workloads
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Comparative tracking of assigned lead queues and conversions.
                  </p>
                </div>
                <Link to="/agents" className="text-xs font-bold text-primary-500 hover:text-primary-600 flex items-center gap-1 group">
                  <span>Manage Agents</span>
                  <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              {agents.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-sm">
                  No sales agents currently active in the CRM workspace.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200/60 dark:border-slate-800/60 text-xs font-bold text-slate-400 uppercase tracking-wider">
                        <th className="pb-3 pl-2">Agent Name</th>
                        <th className="pb-3 text-center">Clearance Tier</th>
                        <th className="pb-3 text-center">Active Workload</th>
                        <th className="pb-3 text-center">Conversions</th>
                        <th className="pb-3 text-center pr-2">Conversion Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                      {agents.map((agent) => (
                        <tr key={agent._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-colors">
                          <td className="py-3.5 pl-2 font-semibold text-slate-700 dark:text-slate-200">
                            {agent.name}
                            <span className="block text-[10px] text-slate-400 font-normal mt-0.5">{agent.email}</span>
                          </td>
                          <td className="py-3.5 text-center">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              agent.tier === 'Senior' 
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/20 dark:border-indigo-800' 
                                : 'bg-slate-100 border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700'
                            }`}>
                              {agent.tier}
                            </span>
                          </td>
                          <td className="py-3.5 text-center font-bold text-slate-600 dark:text-slate-300">
                            {agent.activeWorkload}
                          </td>
                          <td className="py-3.5 text-center text-slate-500 dark:text-slate-400">
                            {agent.conversionStats.convertedCount} / {agent.conversionStats.totalAssignedCount}
                          </td>
                          <td className="py-3.5 text-center pr-2 font-extrabold text-success-600 dark:text-success-400">
                            {agent.conversionStats.conversionRate}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Dynamic System Audit logs Feed */}
          <div className="glass-panel p-6 flex flex-col h-[520px]">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Radio size={17} className="text-primary-500 animate-pulse" />
                  Live System Audit Trail
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Realtime activity streaming from agents & algorithms.
                </p>
              </div>
              <Link to="/logs" className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                View Full
              </Link>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {logs.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                  Waiting for system activities to stream...
                </div>
              ) : (
                logs.map((log) => (
                  <div key={log._id} className="flex gap-3 text-xs leading-relaxed border-b border-slate-100 dark:border-slate-800/40 pb-3">
                    <div className="mt-0.5 text-slate-400 dark:text-slate-500 shrink-0">
                      <Clock size={14} />
                    </div>
                    <div className="flex-1">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {log.userName}
                      </span>{' '}
                      <span className="text-slate-500 dark:text-slate-400">
                        {log.details}
                      </span>
                      <span className="block text-[10px] text-slate-400 dark:text-slate-500 font-normal mt-1">
                        {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ================= AGENT WORKSPACE DASHBOARD ================= */
        <div className="grid grid-cols-1 gap-6">
          {/* Recent Assigned Active Leads Grid */}
          <div className="glass-panel p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <ShieldCheck size={19} className="text-primary-500" />
                  My Action Required Leads
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  These leads are assigned to you and are pending contacted or conversion follow-ups.
                </p>
              </div>
              <Link to="/leads" className="text-xs font-bold text-primary-500 hover:text-primary-600 flex items-center gap-1 group">
                <span>View My Leads Directory</span>
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {recentLeads.length === 0 ? (
              <div className="py-12 text-center text-slate-400 dark:text-slate-500">
                <Users size={48} className="mx-auto text-slate-300 dark:text-slate-800 mb-3" />
                <p className="font-semibold">No active leads assigned to you</p>
                <p className="text-xs mt-1 text-slate-500">
                  When new leads are captured, they will be automatically dispatched to your inbox.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/60 dark:border-slate-800/60 text-xs font-bold text-slate-400 uppercase tracking-wider">
                      <th className="pb-3 pl-2">Customer Name</th>
                      <th className="pb-3">Source</th>
                      <th className="pb-3 text-center">Priority</th>
                      <th className="pb-3 text-center">Status</th>
                      <th className="pb-3 text-right pr-2">Assigned Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                    {recentLeads.map((lead) => (
                      <tr
                        key={lead._id}
                        onClick={() => navigate(`/leads/${lead._id}`)}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-900/20 cursor-pointer transition-colors"
                      >
                        <td className="py-4 pl-2 font-semibold text-slate-700 dark:text-slate-200">
                          {lead.name}
                          <span className="block text-[10px] text-slate-400 font-normal mt-0.5">{lead.email}</span>
                        </td>
                        <td className="py-4 text-slate-500 dark:text-slate-400 font-medium">
                          {lead.source}
                        </td>
                        <td className="py-4 text-center">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getPriorityBadge(lead.priority)}`}>
                            {lead.priority}
                          </span>
                        </td>
                        <td className="py-4 text-center">
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${getStatusBadge(lead.status)}`}>
                            {lead.status}
                          </span>
                        </td>
                        <td className="py-4 text-right pr-2 text-slate-400 dark:text-slate-500 text-xs font-medium">
                          {new Date(lead.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
