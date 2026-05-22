import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  TrendingUp,
  Users,
  Target,
  UserCheck,
  Percent,
  Calendar,
  PieChart as PieIcon,
  BarChart4,
  RefreshCw,
  Loader
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const COLORS = [
  '#6366f1', // Indigo
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#38bdf8', // Light Blue
  '#ec4899', // Pink
  '#a855f7', // Purple
  '#64748b'  // Slate
];

const FUNNEL_COLORS = {
  New: '#94a3b8',
  Assigned: '#6366f1',
  Contacted: '#38bdf8',
  Interested: '#f59e0b',
  Converted: '#10b981',
  Rejected: '#ef4444'
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3.5 border border-slate-200 dark:border-slate-800 rounded-xl shadow-glass text-xs font-semibold">
        <p className="text-slate-800 dark:text-slate-200 font-bold mb-1">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} style={{ color: entry.color }} className="flex justify-between gap-4 mt-0.5">
            <span className="capitalize">{entry.name}:</span>
            <span className="font-extrabold">{entry.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const Analytics = () => {
  const { user, showToast } = useAuth();
  const { refreshTrigger } = useSocket();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchData();
  }, [refreshTrigger]);

  const fetchData = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const [overviewRes, conversionRes] = await Promise.all([
        api.get('/analytics/overview'),
        api.get('/analytics/conversion')
      ]);

      if (overviewRes.data.success && conversionRes.data.success) {
        setOverview(overviewRes.data.data);
        setChartData(conversionRes.data.data);
        if (isManual) showToast('Analytics reports fully synchronized.', 'success');
      }
    } catch (err) {
      console.error('Error fetching analytics:', err);
      showToast(err.response?.data?.message || 'Failed to fetch analytics metrics.', 'danger');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-4">
        <Loader className="animate-spin text-primary-500 w-10 h-10" />
        <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
          Loading detailed marketing performance indices...
        </p>
      </div>
    );
  }

  // Pre-process funnel stage data for custom bar coloring
  const processedFunnelData = chartData?.funnelDistribution?.map(item => ({
    ...item,
    fill: FUNNEL_COLORS[item.stage] || '#6366f1'
  })) || [];

  const isAdmin = user?.role === 'admin';

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header section with glassmorphic style */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 glass-panel">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 bg-clip-text text-transparent dark:from-primary-400 dark:to-indigo-400">
            System & Conversion Analytics
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm sm:text-base">
            Track business volumes, agent conversion rates, and pipeline performance stages.
          </p>
        </div>
        <button
          onClick={() => fetchData(true)}
          disabled={refreshing}
          className="glass-btn-secondary w-full sm:w-auto"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Synchronize Stats</span>
        </button>
      </div>

      {/* KPI Overview Grid */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Total Leads */}
          <div className="glass-panel p-5 relative overflow-hidden flex flex-col justify-between min-h-[120px] transition-all duration-300 hover:shadow-md">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Total Volume
              </span>
              <span className="font-extrabold text-2xl sm:text-3xl text-slate-800 dark:text-slate-100 block mt-1">
                {overview.totalLeads}
              </span>
            </div>
            <div className="flex justify-between items-center mt-3">
              <span className="text-xs text-slate-500">Gross leads pool</span>
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
                <Users size={18} />
              </div>
            </div>
          </div>

          {/* Active Workload */}
          <div className="glass-panel p-5 relative overflow-hidden flex flex-col justify-between min-h-[120px] transition-all duration-300 hover:shadow-md">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Active Pipelines
              </span>
              <span className="font-extrabold text-2xl sm:text-3xl text-slate-800 dark:text-slate-100 block mt-1">
                {overview.activeLeads}
              </span>
            </div>
            <div className="flex justify-between items-center mt-3">
              <span className="text-xs text-slate-500">Currently in progress</span>
              <div className="p-2 rounded-xl bg-sky-500/10 text-sky-500 dark:text-sky-400">
                <Target size={18} />
              </div>
            </div>
          </div>

          {/* Converted Leads */}
          <div className="glass-panel p-5 relative overflow-hidden flex flex-col justify-between min-h-[120px] transition-all duration-300 hover:shadow-md">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Won Accounts
              </span>
              <span className="font-extrabold text-2xl sm:text-3xl text-slate-800 dark:text-slate-100 block mt-1">
                {overview.convertedLeads}
              </span>
            </div>
            <div className="flex justify-between items-center mt-3">
              <span className="text-xs text-slate-500">Successful conversions</span>
              <div className="p-2 rounded-xl bg-success-500/10 text-success-500 dark:text-success-400">
                <UserCheck size={18} />
              </div>
            </div>
          </div>

          {/* Conversion Rate */}
          <div className="glass-panel p-5 relative overflow-hidden flex flex-col justify-between min-h-[120px] transition-all duration-300 hover:shadow-md">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Won Ratio
              </span>
              <span className="font-extrabold text-2xl sm:text-3xl text-slate-800 dark:text-slate-100 block mt-1">
                {overview.conversionRate}%
              </span>
            </div>
            <div className="flex justify-between items-center mt-3">
              <span className="text-xs text-slate-500">Avg conversion efficiency</span>
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 dark:text-amber-400">
                <Percent size={18} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Primary Graphs Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Area Chart (6 Months) */}
        <div className="glass-panel p-5 col-span-1 lg:col-span-2 flex flex-col justify-between min-h-[380px]">
          <div className="flex items-center gap-2 mb-4">
            <Calendar size={18} className="text-primary-500" />
            <h3 className="font-bold text-base text-slate-800 dark:text-slate-200">
              Monthly Inflow and Conversion Trends
            </h3>
          </div>
          <div className="flex-1 min-h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData?.monthlyTrend || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorConverted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.15)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" name="Inbound Leads" dataKey="leads" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorLeads)" />
                <Area type="monotone" name="Converted Leads" dataKey="converted" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorConverted)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Lead Sources Pie Chart */}
        <div className="glass-panel p-5 flex flex-col justify-between min-h-[380px]">
          <div className="flex items-center gap-2 mb-4">
            <PieIcon size={18} className="text-primary-500" />
            <h3 className="font-bold text-base text-slate-800 dark:text-slate-200">
              Lead Channel Sources
            </h3>
          </div>
          {chartData?.leadSources && chartData.leadSources.length > 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="w-full h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData.leadSources}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {chartData.leadSources.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              {/* Custom Legends Grid */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-4 max-h-[80px] overflow-y-auto w-full px-2">
                {chartData.leadSources.map((source, index) => (
                  <div key={source.name} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="truncate">{source.name}:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 ml-auto">{source.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              No lead sources data available.
            </div>
          )}
        </div>
      </div>

      {/* Secondary Graphs Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Funnel Stage Bar Chart */}
        <div className="glass-panel p-5 flex flex-col justify-between min-h-[380px]">
          <div className="flex items-center gap-2 mb-4">
            <BarChart4 size={18} className="text-primary-500" />
            <h3 className="font-bold text-base text-slate-800 dark:text-slate-200">
              Conversion Pipeline Funnel
            </h3>
          </div>
          <div className="flex-1 min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={processedFunnelData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.15)" />
                <XAxis dataKey="stage" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {processedFunnelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales Agent Rankings Bar Chart (Only visible to Admin) */}
        <div className="glass-panel p-5 col-span-1 lg:col-span-2 flex flex-col justify-between min-h-[380px]">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={18} className="text-primary-500" />
            <h3 className="font-bold text-base text-slate-800 dark:text-slate-200">
              {isAdmin ? 'Sales Agent Workload & Win Ratios' : 'My Dynamic KPI Standings'}
            </h3>
          </div>

          {isAdmin ? (
            chartData?.agentComparison && chartData.agentComparison.length > 0 ? (
              <div className="flex-1 min-h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData.agentComparison} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.15)" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                    <Bar name="Assigned Pool" dataKey="leadsAssigned" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar name="Converted (Won)" dataKey="convertedLeads" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar name="Active Workload" dataKey="activeWorkload" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                No sales agents comparison metrics found.
              </div>
            )
          ) : (
            // Agent personalized tips and conversion index
            <div className="flex-1 flex flex-col justify-between p-4 bg-slate-50/50 dark:bg-slate-800/10 border border-slate-100 dark:border-slate-800/50 rounded-2xl">
              <div className="space-y-4">
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  As a Sales Representative, your lead volume and close ratio are dynamically updated by the automatic routing assignment service.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                      My Gross Assigned
                    </span>
                    <p className="font-extrabold text-xl mt-1 text-slate-800 dark:text-slate-100">
                      {overview.totalLeads}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                      My Won Leads
                    </span>
                    <p className="font-extrabold text-xl mt-1 text-slate-800 dark:text-slate-100">
                      {overview.convertedLeads}
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs leading-relaxed">
                <span className="font-extrabold block mb-1">💡 Performance Strategy Tip</span>
                Target the <strong className="font-bold">Interested</strong> leads currently sitting in your pipeline. Reaching out with personalized email outreach could increase your overall Won Ratio by up to 15%.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
