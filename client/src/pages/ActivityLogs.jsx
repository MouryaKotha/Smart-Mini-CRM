import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  ScrollText,
  Search,
  Filter,
  Calendar,
  User,
  ArrowLeft,
  ArrowRight,
  Loader,
  RefreshCw,
  Clock,
  Activity
} from 'lucide-react';

const ACTION_COLORS = {
  LOGIN_SUCCESS: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20',
  LOGIN_FAILED: 'bg-danger-500/10 text-danger-500 border-danger-500/20',
  AGENT_CREATED: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  LEAD_CREATED: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  ASSIGNED: 'bg-sky-500/10 text-sky-500 border-sky-500/20',
  CSV_IMPORT: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  SETTINGS_UPDATE: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  STATUS_CHANGE: 'bg-teal-500/10 text-teal-500 border-teal-500/20',
  LEAD_DELETED: 'bg-danger-500/10 text-danger-500 border-danger-500/20'
};

const ActivityLogs = () => {
  const { showToast } = useAuth();
  const { refreshTrigger } = useSocket();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Pagination & Filtering state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('All');

  useEffect(() => {
    fetchLogs(currentPage);
  }, [currentPage, refreshTrigger]);

  const fetchLogs = async (pageNumber = 1, isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const res = await api.get(`/logs?page=${pageNumber}&limit=20`);
      if (res.data.success) {
        setLogs(res.data.logs);
        setTotalPages(res.data.pagination.totalPages);
        setCurrentPage(res.data.pagination.currentPage);
        if (isManual) showToast('System audit trail refreshed.', 'success');
      }
    } catch (err) {
      console.error('Error fetching logs:', err);
      showToast(err.response?.data?.message || 'Failed to fetch activity logs.', 'danger');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const formatDate = (dateString) => {
    const d = new Date(dateString);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(prev => prev + 1);
    }
  };

  // Perform search and filter dynamically on the client side
  const filteredLogs = logs.filter(log => {
    const detailsMatch = log.details?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
    const userMatch = log.userName?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
    const matchesSearch = detailsMatch || userMatch;

    const matchesAction = actionFilter === 'All' || log.actionType === actionFilter;

    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Glassmorphic Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 glass-panel">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 bg-clip-text text-transparent dark:from-primary-400 dark:to-indigo-400">
            System Activity Audit Trail
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm sm:text-base font-medium">
            Chronological log of user registrations, manual/automatic lead distributions, and settings adjustments.
          </p>
        </div>
        <button
          onClick={() => fetchLogs(currentPage, true)}
          disabled={refreshing}
          className="glass-btn-secondary w-full sm:w-auto"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Filter and Search Actions bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search logs by keyword or operator name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="glass-input pl-11 w-full"
          />
        </div>

        {/* Action Type Filter */}
        <div className="relative flex items-center">
          <Filter className="absolute left-3.5 text-slate-400 pointer-events-none" size={18} />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="glass-input pl-11 w-full appearance-none cursor-pointer"
          >
            <option value="All">All Operations</option>
            <option value="LOGIN_SUCCESS">Login Successful</option>
            <option value="AGENT_CREATED">Agent Registrations</option>
            <option value="LEAD_CREATED">Lead Creation</option>
            <option value="ASSIGNED">Lead Assignment Routing</option>
            <option value="CSV_IMPORT">Batch Imports</option>
            <option value="SETTINGS_UPDATE">System Parameter Updates</option>
            <option value="LEAD_DELETED">Lead/Agent Deletions</option>
          </select>
        </div>
      </div>

      {/* Log Feed Container */}
      {loading ? (
        <div className="glass-panel p-8 space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex gap-4 items-center pulse-skeleton">
              <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="glass-panel p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
            <ScrollText size={28} />
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">No activity logs found</h3>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              There are no audit logs matches for the selected filters.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Timeline Feed Container */}
          <div className="glass-panel overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredLogs.map((log) => {
                const badgeStyle = ACTION_COLORS[log.actionType] || 'bg-slate-100 text-slate-600 border-slate-200';
                const operatorInitial = log.userName ? log.userName.charAt(0).toUpperCase() : 'S';

                return (
                  <div key={log._id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-all duration-150 hover:bg-slate-50/40 dark:hover:bg-slate-800/10">
                    <div className="flex items-start gap-3.5">
                      {/* Operator avatar */}
                      <div className="flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-tr from-primary-500 to-indigo-600 text-white font-bold text-sm shrink-0 shadow-sm">
                        {operatorInitial}
                      </div>

                      {/* Log details */}
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 leading-snug">
                          {log.details}
                        </p>
                        
                        {/* Meta tags */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 font-medium">
                          <span className="flex items-center gap-1">
                            <User size={13} />
                            {log.userName} 
                            {log.user?.role && (
                              <span className="text-[10px] lowercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold border border-slate-200/50 dark:border-slate-700/50">
                                {log.user.role}
                              </span>
                            )}
                          </span>
                          <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
                          <span className="flex items-center gap-1">
                            <Clock size={13} />
                            {formatDate(log.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Tag */}
                    <div className="shrink-0 flex items-center self-start sm:self-center">
                      <span className={`inline-flex items-center px-2.5 py-1 text-[11px] font-extrabold rounded-full border ${badgeStyle} tracking-wide uppercase`}>
                        <Activity size={10} className="mr-1" />
                        {log.actionType.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Simple Premium Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 glass-panel">
              <button
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className="glass-btn-secondary py-2 px-3 text-xs disabled:opacity-40"
              >
                <ArrowLeft size={16} />
                <span>Prev Page</span>
              </button>

              <span className="text-xs text-slate-500 font-semibold">
                Page {currentPage} of {totalPages}
              </span>

              <button
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className="glass-btn-secondary py-2 px-3 text-xs disabled:opacity-40"
              >
                <span>Next Page</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ActivityLogs;
