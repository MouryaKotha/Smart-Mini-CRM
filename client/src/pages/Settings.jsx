import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  Settings as SettingsIcon,
  ToggleLeft,
  ToggleRight,
  GitBranch,
  Shield,
  HelpCircle,
  Loader,
  RefreshCw,
  Award,
  Layers,
  Repeat,
  Zap,
  Activity,
  Sparkles,
  Clock
} from 'lucide-react';

const Settings = () => {
  const { showToast } = useAuth();
  const { refreshTrigger, setRefreshTrigger } = useSocket();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    currentAlgorithm: 'ROUND_ROBIN',
    isAutoDistributionEnabled: true
  });
  const [agents, setAgents] = useState([]);

  // Calculations for Diagnostics
  const getRoundRobinQueue = () => {
    return [...agents].sort((a, b) => {
      const timeA = a.lastAssignedAt ? new Date(a.lastAssignedAt).getTime() : 0;
      const timeB = b.lastAssignedAt ? new Date(b.lastAssignedAt).getTime() : 0;
      return timeA - timeB;
    });
  };

  const getWorkloadBalancingQueue = () => {
    return [...agents].sort((a, b) => {
      const loadA = a.activeWorkload || 0;
      const loadB = b.activeWorkload || 0;
      if (loadA !== loadB) return loadA - loadB;
      const timeA = a.lastAssignedAt ? new Date(a.lastAssignedAt).getTime() : 0;
      const timeB = b.lastAssignedAt ? new Date(b.lastAssignedAt).getTime() : 0;
      return timeA - timeB;
    });
  };

  const getPriorityBasedQueues = () => {
    const seniors = agents.filter(a => a.tier === 'Senior');
    const sortedSeniors = [...seniors].sort((a, b) => {
      const loadA = a.activeWorkload || 0;
      const loadB = b.activeWorkload || 0;
      if (loadA !== loadB) return loadA - loadB;
      const timeA = a.lastAssignedAt ? new Date(a.lastAssignedAt).getTime() : 0;
      const timeB = b.lastAssignedAt ? new Date(b.lastAssignedAt).getTime() : 0;
      return timeA - timeB;
    });
    const sortedAll = getWorkloadBalancingQueue();
    return { sortedSeniors, sortedAll };
  };

  useEffect(() => {
    fetchSettings();
  }, [refreshTrigger]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/settings');
      if (res.data.success) {
        setSettings(res.data.settings);
      }
      
      const agentsRes = await api.get('/agents');
      if (agentsRes.data.success) {
        setAgents(agentsRes.data.agents);
      }
    } catch (err) {
      console.error('Error fetching settings & agents:', err);
      showToast('Failed to load system assignment parameters.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAuto = async () => {
    const nextState = !settings.isAutoDistributionEnabled;
    setSaving(true);
    try {
      const res = await api.put('/settings', {
        isAutoDistributionEnabled: nextState
      });
      if (res.data.success) {
        setSettings(res.data.settings);
        showToast(
          `Automated lead distribution is now ${nextState ? 'enabled' : 'paused'}.`,
          'success'
        );
        setRefreshTrigger(prev => prev + 1);
      }
    } catch (err) {
      console.error('Error toggling auto distribution:', err);
      showToast(err.response?.data?.message || 'Failed to update system settings.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectAlgo = async (algoName) => {
    if (settings.currentAlgorithm === algoName) return;
    setSaving(true);
    try {
      const res = await api.put('/settings', {
        currentAlgorithm: algoName
      });
      if (res.data.success) {
        setSettings(res.data.settings);
        showToast(
          `System distribution algorithm successfully changed to ${algoName}.`,
          'success'
        );
        setRefreshTrigger(prev => prev + 1);
      }
    } catch (err) {
      console.error('Error updating routing algorithm:', err);
      showToast(err.response?.data?.message || 'Failed to alter routing algorithm.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-4">
        <Loader className="animate-spin text-primary-500 w-10 h-10" />
        <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
          Accessing central system parameters...
        </p>
      </div>
    );
  }

  const algorithms = [
    {
      id: 'ROUND_ROBIN',
      name: 'Round Robin',
      icon: Repeat,
      color: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
      description: 'Ensures absolute and equal lead volumes across all active agents. Circular sequential assignments without taking workload size or seniority into consideration.',
      pros: ['Guarantees absolute equality', 'Highly predictable assignment logic', 'Zero lead starvation'],
      cons: ['Can overload sluggish agents', 'Disregards lead priority level and seniority suitability']
    },
    {
      id: 'WORKLOAD_BALANCING',
      name: 'Workload Balancing',
      icon: Layers,
      color: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
      description: 'Maximizes customer response speed by dynamically routing incoming leads to whichever active agent currently has the absolute smallest workload queue size.',
      pros: ['Prevents agent pipeline bottlenecks', 'Maintains swift customer responsiveness', 'Adapts dynamically to high close ratios'],
      cons: ['May result in unequal total leads assigned', 'Disregards agent conversion rates']
    },
    {
      id: 'PRIORITY_BASED',
      name: 'Priority-Based Routing',
      icon: Award,
      color: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
      description: 'Advanced rule-based routing: High-priority leads are exclusively routed to Senior Sales Agents. Low & Medium priority leads are shared equally. Fallbacks to all agents if no Seniors are active.',
      pros: ['Places premium customers with experienced staff', 'Optimizes deal closure chances', 'Flexible seniority queue fail-safes'],
      cons: ['Slightly higher computation complexity', 'Slower lead assignments if Senior agents are busy']
    }
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header section with glassmorphism */}
      <div className="p-6 glass-panel flex justify-between items-center">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 bg-clip-text text-transparent dark:from-primary-400 dark:to-indigo-400">
            System Distribution Settings
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm sm:text-base">
            Configure how incoming customer leads are automatically distributed in real-time.
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-primary-500/10 text-primary-500 shrink-0 hidden sm:block">
          <SettingsIcon size={24} className="animate-spin" style={{ animationDuration: '6s' }} />
        </div>
      </div>

      {/* Main configuration settings box */}
      <div className="glass-panel p-6 space-y-6">
        <h2 className="font-extrabold text-lg text-slate-800 dark:text-slate-200 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3">
          <GitBranch size={18} className="text-primary-500" />
          Automated Assignment Controller
        </h2>

        {/* Dynamic toggler switch */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/40">
          <div className="space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              Real-time Auto Lead Distribution
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider ${
                settings.isAutoDistributionEnabled 
                  ? 'bg-success-500/10 text-success-500' 
                  : 'bg-danger-500/10 text-danger-500'
              }`}>
                {settings.isAutoDistributionEnabled ? 'ENABLED' : 'PAUSED'}
              </span>
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl">
              When enabled, new leads (either manually entered or imported in batches via CSV) will be immediately assigned to active sales agents using the active algorithm below.
            </p>
          </div>

          <button
            onClick={handleToggleAuto}
            disabled={saving}
            className={`p-1.5 rounded-xl transition-all duration-300 flex items-center justify-center shrink-0 ${
              settings.isAutoDistributionEnabled
                ? 'text-success-500 hover:text-success-600 hover:bg-success-500/10'
                : 'text-slate-400 hover:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {settings.isAutoDistributionEnabled ? (
              <ToggleRight className="w-12 h-12" />
            ) : (
              <ToggleLeft className="w-12 h-12" />
            )}
          </button>
        </div>
      </div>

      {/* Live Assignment Queue Diagnostics */}
      {agents.length > 0 && (
        <div className="glass-panel p-6 space-y-4">
          <h2 className="font-extrabold text-lg text-slate-800 dark:text-slate-200 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3">
            <Activity size={18} className="text-primary-500 animate-pulse" />
            Live Queue Diagnostics & Simulator Dry-Run
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl">
            See exactly how the next lead will be routed in real-time under the active settings.
          </p>

          {settings.currentAlgorithm === 'ROUND_ROBIN' && (
            <div className="space-y-3">
              <div className="p-3 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-xl border border-indigo-500/10 text-xs text-indigo-700 dark:text-indigo-400 leading-relaxed">
                🔄 <strong>Round Robin sequence:</strong> The engine selects the active agent who has not received a lead for the longest time.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {getRoundRobinQueue().map((agent, index) => (
                  <div 
                    key={agent._id} 
                    className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
                      index === 0 
                        ? 'border-primary-500 bg-primary-500/5 shadow-sm relative overflow-hidden' 
                        : 'border-slate-100 dark:border-slate-800/40 bg-white/40 dark:bg-slate-900/20'
                    }`}
                  >
                    {index === 0 && (
                      <span className="absolute top-1 right-2 text-[9px] font-extrabold text-primary-500 tracking-wider animate-pulse flex items-center gap-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary-500"></span> NEXT UP
                      </span>
                    )}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                      index === 0 ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      {index + 1}
                    </div>
                    <div className="truncate">
                      <p className="font-bold text-xs text-slate-700 dark:text-slate-300 truncate">{agent.name}</p>
                      <p className="text-[9px] text-slate-400 mt-0.5 flex items-center gap-1">
                        <Clock size={9} />
                        {agent.lastAssignedAt 
                          ? `Assigned: ${new Date(agent.lastAssignedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`
                          : 'Never assigned'
                        }
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {settings.currentAlgorithm === 'WORKLOAD_BALANCING' && (
            <div className="space-y-3">
              <div className="p-3 bg-sky-500/5 dark:bg-sky-500/10 rounded-xl border border-sky-500/10 text-xs text-sky-700 dark:text-sky-400 leading-relaxed">
                ⚖️ <strong>Workload Balancing diagnostics:</strong> The engine selects the active agent with the smallest pipeline queue size.
              </div>
              <div className="space-y-2.5">
                {getWorkloadBalancingQueue().map((agent, index) => {
                  const minLoad = Math.min(...agents.map(a => a.activeWorkload || 0));
                  const isMin = (agent.activeWorkload || 0) === minLoad;
                  return (
                    <div 
                      key={agent._id}
                      className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isMin && index === 0
                          ? 'border-primary-500 bg-primary-500/5 shadow-sm'
                          : 'border-slate-100 dark:border-slate-800/40 bg-white/40 dark:bg-slate-900/20'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-2.5 h-2.5 rounded-full ${
                          isMin && index === 0 ? 'bg-primary-500 animate-ping' : 'bg-slate-300 dark:bg-slate-850'
                        }`} />
                        <div>
                          <p className="font-bold text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            {agent.name}
                            {isMin && index === 0 && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-primary-500 text-white leading-none">
                                NEXT ASSIGNMENT
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <div className="w-28 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden shrink-0 hidden xs:block">
                          <div 
                            className={`h-full rounded-full ${isMin && index === 0 ? 'bg-primary-500' : 'bg-slate-400 dark:bg-slate-650'}`}
                            style={{ width: `${Math.min(100, (((agent.activeWorkload || 0) + 0.1) / 10) * 100)}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 w-12 text-right">
                          {agent.activeWorkload || 0} active
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {settings.currentAlgorithm === 'PRIORITY_BASED' && (
            <div className="space-y-3">
              <div className="p-3 bg-amber-500/5 dark:bg-amber-500/10 rounded-xl border border-amber-500/10 text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                🎯 <strong>Priority-Based Routing queues:</strong> High-priority leads are routed *exclusively* to active Senior Agents using Workload Balancing. Low & Medium priority leads go to all active agents.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* High Priority Target Queue */}
                <div className="p-4 rounded-xl border border-rose-500/10 bg-rose-500/5 dark:bg-rose-950/10 space-y-3">
                  <p className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <Zap size={14} className="animate-bounce" />
                    High Priority Leads Target Queue
                  </p>
                  {getPriorityBasedQueues().sortedSeniors.length === 0 ? (
                    <p className="text-[10px] text-slate-400">No Senior agents currently active. Falls back to all agents.</p>
                  ) : (
                    <div className="space-y-2">
                      {getPriorityBasedQueues().sortedSeniors.map((agent, idx) => (
                        <div key={agent._id} className={`p-2 rounded bg-white/60 dark:bg-slate-900/30 text-xs flex justify-between items-center ${idx === 0 ? 'border border-rose-400/50' : 'border border-transparent'}`}>
                          <span className="font-bold text-slate-700 dark:text-slate-300">{agent.name}</span>
                          <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${idx === 0 ? 'bg-rose-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                            {idx === 0 ? 'NEXT VIP ASSIGNMENT' : `Seniors queue #${idx+1}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Normal Leads Queue */}
                <div className="p-4 rounded-xl border border-primary-500/10 bg-primary-500/5 dark:bg-primary-950/10 space-y-3">
                  <p className="text-xs font-bold text-primary-600 dark:text-primary-400 flex items-center gap-1.5">
                    <Sparkles size={14} />
                    Medium & Low Leads Target Queue
                  </p>
                  <div className="space-y-2">
                    {getPriorityBasedQueues().sortedAll.slice(0, 3).map((agent, idx) => (
                      <div key={agent._id} className={`p-2 rounded bg-white/60 dark:bg-slate-900/30 text-xs flex justify-between items-center ${idx === 0 ? 'border border-primary-400/50' : 'border border-transparent'}`}>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{agent.name}</span>
                        <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${idx === 0 ? 'bg-primary-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                          {idx === 0 ? 'NEXT ASSIGNMENT' : `Queue #${idx+1}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Algorithms Selector Section */}
      <div className="space-y-4">
        <h2 className="font-extrabold text-lg text-slate-800 dark:text-slate-200 flex items-center gap-2 px-1">
          <Layers size={18} className="text-primary-500" />
          Active Routing Strategy
        </h2>

        <div className="space-y-4">
          {algorithms.map((algo) => {
            const isSelected = settings.currentAlgorithm === algo.id;
            const IconComponent = algo.icon;

            return (
              <div
                key={algo.id}
                onClick={() => !saving && handleSelectAlgo(algo.id)}
                className={`glass-panel p-6 cursor-pointer transition-all duration-300 relative hover:shadow-md flex flex-col justify-between ${
                  isSelected
                    ? 'border-2 border-primary-500 scale-[1.01] shadow-lg shadow-primary-500/5'
                    : 'border-2 border-transparent hover:border-slate-200 dark:hover:border-slate-800/80 opacity-90 hover:opacity-100'
                }`}
              >
                {/* Selected Indicator Badge */}
                {isSelected && (
                  <span className="absolute top-4 right-4 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-primary-500 text-white tracking-wider">
                    ACTIVE ROUTING
                  </span>
                )}

                <div className="flex gap-4 items-start">
                  <div className={`p-3 rounded-2xl border shrink-0 ${algo.color}`}>
                    <IconComponent size={24} />
                  </div>
                  <div className="space-y-2 flex-1">
                    <h3 className="font-bold text-base text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      {algo.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      {algo.description}
                    </p>

                    {/* Dynamic details lists */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 mt-1 border-t border-slate-100 dark:border-slate-800/50">
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-extrabold uppercase text-success-500 tracking-wider">
                          Advantages
                        </span>
                        <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1 list-disc pl-4">
                          {algo.pros.map((pro, i) => (
                            <li key={i}>{pro}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-extrabold uppercase text-danger-500 tracking-wider">
                          Considerations
                        </span>
                        <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1 list-disc pl-4">
                          {algo.cons.map((con, i) => (
                            <li key={i}>{con}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Safety Notice block */}
      <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs leading-relaxed flex gap-3">
        <Shield size={18} className="shrink-0 text-indigo-500 mt-0.5 animate-pulse" />
        <div>
          <span className="font-extrabold block mb-0.5">Real-time Synchronization Broadcast</span>
          Lead assignment parameter updates are immediately synchronized and pushed to all active pages. Any changes to routing rules will affect all leads entered or imported in batches moving forward.
        </div>
      </div>
    </div>
  );
};

export default Settings;
