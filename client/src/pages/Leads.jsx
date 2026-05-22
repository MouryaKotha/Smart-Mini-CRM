import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/api';
import {
  Search,
  Filter,
  Plus,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Upload,
  Download,
  X,
  Mail,
  Phone,
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';

const Leads = () => {
  const { user, showToast } = useAuth();
  const { refreshTrigger } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = user?.role === 'admin';

  // 1. CRM Leads & Pagination State
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({
    totalLeads: 0,
    totalPages: 1,
    currentPage: 1,
    limit: 10,
  });
  const [loading, setLoading] = useState(true);

  // 2. Filter & Sort State
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [priority, setPriority] = useState('All');
  const [source, setSource] = useState('All');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  // 3. Create Lead Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newLead, setNewLead] = useState({
    name: '',
    email: '',
    phone: '',
    source: 'Website',
    priority: 'Medium',
    notes: '',
  });
  const [submitLoading, setSubmitLoading] = useState(false);

  // 4. CSV Import Modal State
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvLoading, setCsvLoading] = useState(false);
  const fileInputRef = useRef(null);

  // Custom debounced search hook
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // Reset to page 1 on search
    }, 450);

    return () => {
      clearTimeout(handler);
    };
  }, [search]);

  // Open modal if redirected from Dashboard quick-add
  useEffect(() => {
    if (location.search.includes('create=true') && isAdmin) {
      setIsCreateModalOpen(true);
      // Clean query parameter
      navigate('/leads', { replace: true });
    }
  }, [location, isAdmin, navigate]);

  // Load Leads matching queries
  const fetchLeads = async () => {
    try {
      setLoading(true);
      let url = `/leads?page=${page}&limit=${pagination.limit}&sort=${sort}`;
      if (debouncedSearch) url += `&search=${encodeURIComponent(debouncedSearch)}`;
      if (status !== 'All') url += `&status=${status}`;
      if (priority !== 'All') url += `&priority=${priority}`;
      if (source !== 'All') url += `&source=${source}`;

      const response = await api.get(url);
      if (response.data.success) {
        setLeads(response.data.leads);
        setPagination(response.data.pagination);
      }
    } catch (error) {
      console.error('Error fetching leads:', error);
      showToast('Failed to load leads list', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [page, debouncedSearch, status, priority, source, sort, refreshTrigger]);

  // Handle Form Submission for Create Lead
  const handleCreateLead = async (e) => {
    e.preventDefault();
    setErrorModal('');
    
    if (!newLead.name || !newLead.email || !newLead.phone) {
      showToast('Please provide Name, Email, and Phone', 'warning');
      return;
    }

    try {
      setSubmitLoading(true);
      const response = await api.post('/leads', newLead);
      if (response.data.success) {
        showToast(`Lead "${newLead.name}" created and automatically distributed!`, 'success');
        setIsCreateModalOpen(false);
        // Reset form
        setNewLead({
          name: '',
          email: '',
          phone: '',
          source: 'Website',
          priority: 'Medium',
          notes: '',
        });
        setPage(1);
        fetchLeads();
      }
    } catch (err) {
      console.error('Create lead error:', err);
      const msg = err.response?.data?.message || 'Failed to create lead.';
      showToast(msg, 'danger');
    } finally {
      setSubmitLoading(false);
    }
  };

  const [errorModal, setErrorModal] = useState('');

  // Handle CSV upload and parsing using HTML5 FileReader
  const handleCsvImport = async (e) => {
    e.preventDefault();
    if (!csvFile) {
      showToast('Please select a valid CSV file to upload', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const csvText = event.target.result;
      try {
        setCsvLoading(true);
        const response = await api.post('/leads/import-csv', { csvString: csvText });
        if (response.data.success) {
          showToast(response.data.message, 'success');
          setIsCsvModalOpen(false);
          setCsvFile(null);
          setPage(1);
          fetchLeads();
        }
      } catch (err) {
        console.error('CSV import error:', err);
        const msg = err.response?.data?.message || 'Failed to import CSV leads.';
        showToast(msg, 'danger');
      } finally {
        setCsvLoading(false);
      }
    };
    reader.readAsText(csvFile);
  };

  // Handle CSV Download matching current filters
  const handleCsvExport = async () => {
    try {
      let url = '/leads/export-csv?';
      if (debouncedSearch) url += `&search=${encodeURIComponent(debouncedSearch)}`;
      if (status !== 'All') url += `&status=${status}`;
      if (priority !== 'All') url += `&priority=${priority}`;
      if (source !== 'All') url += `&source=${source}`;

      // Call API and download attachment file directly
      const response = await api.get(url, { responseType: 'blob' });
      
      const fileBlob = new Blob([response.data], { type: 'text/csv' });
      const downloadUrl = window.URL.createObjectURL(fileBlob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', `leads_export_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('CSV Export downloaded successfully', 'success');
    } catch (error) {
      console.error('CSV Export Error:', error);
      showToast('Failed to download CSV export', 'danger');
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

  return (
    <div className="space-y-6">
      {/* Title Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
            {isAdmin ? 'Leads Intelligence Directory' : 'My Leads Directory'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isAdmin ? 'Manage, batch-import, export, and dynamically route sales pipeline leads' : 'Track and follow up on customer accounts assigned to you'}
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsCsvModalOpen(true)}
              className="glass-btn-secondary py-2 px-3 flex items-center justify-center gap-1.5"
            >
              <Upload size={16} />
              <span>Import CSV</span>
            </button>

            <button
              onClick={handleCsvExport}
              className="glass-btn-secondary py-2 px-3 flex items-center justify-center gap-1.5"
            >
              <Download size={16} />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="glass-btn-primary py-2 px-3.5 flex items-center justify-center gap-1.5 text-xs"
            >
              <Plus size={18} />
              <span>Create Lead</span>
            </button>
          </div>
        )}
      </div>

      {/* Advanced Filters Panel */}
      <div className="glass-panel p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 items-end">
        {/* Search Input */}
        <div className="md:col-span-2">
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Search Customers
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search size={15} />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="glass-input w-full pl-9 py-2"
              placeholder="Name, email, phone, source..."
            />
          </div>
        </div>

        {/* Status Dropdown */}
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Pipeline Stage
          </label>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="glass-input w-full cursor-pointer py-2 text-xs"
          >
            <option value="All">All Statuses</option>
            <option value="New">New</option>
            <option value="Assigned">Assigned</option>
            <option value="Contacted">Contacted</option>
            <option value="Interested">Interested</option>
            <option value="Converted">Converted</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {/* Priority Dropdown */}
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Priority level
          </label>
          <select
            value={priority}
            onChange={(e) => { setPriority(e.target.value); setPage(1); }}
            className="glass-input w-full cursor-pointer py-2 text-xs"
          >
            <option value="All">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {/* Sort Dropdown */}
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Sort Order
          </label>
          <select
            value={sort}
            onChange={(e) => { setSort(e.target.value); setPage(1); }}
            className="glass-input w-full cursor-pointer py-2 text-xs"
          >
            <option value="newest">Newest Created</option>
            <option value="oldest">Oldest Created</option>
            <option value="name-asc">Name (A-Z)</option>
            <option value="name-desc">Name (Z-A)</option>
          </select>
        </div>
      </div>

      {/* Main Leads Table list */}
      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4 pulse-skeleton">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-12 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
            ))}
          </div>
        ) : leads.length === 0 ? (
          <div className="py-16 text-center text-slate-400 dark:text-slate-500">
            <AlertCircle size={48} className="mx-auto text-slate-300 dark:text-slate-800 mb-3" />
            <p className="font-semibold text-lg">No matching leads found</p>
            <p className="text-xs mt-1 text-slate-500">
              Try adjusting your filters or search conditions to locate lead records.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200/60 dark:border-slate-800/60 text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/20">
                  <th className="py-3.5 pl-6">Customer Info</th>
                  <th className="py-3.5">Lead Source</th>
                  <th className="py-3.5 text-center">Priority</th>
                  <th className="py-3.5 text-center">Pipeline Status</th>
                  <th className="py-3.5">Assigned Representative</th>
                  <th className="py-3.5 pr-6 text-right">Created Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                {leads.map((lead) => (
                  <tr
                    key={lead._id}
                    onClick={() => navigate(`/leads/${lead._id}`)}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-900/25 cursor-pointer transition-colors group"
                  >
                    {/* Customer Info */}
                    <td className="py-4 pl-6">
                      <div className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                        {lead.name}
                      </div>
                      <div className="flex items-center gap-3 text-slate-400 dark:text-slate-500 text-xs font-medium mt-1">
                        <span className="flex items-center gap-1"><Mail size={12} /> {lead.email}</span>
                        <span className="flex items-center gap-1"><Phone size={12} /> {lead.phone}</span>
                      </div>
                    </td>

                    {/* Lead Source */}
                    <td className="py-4 font-medium text-slate-600 dark:text-slate-300">
                      {lead.source}
                    </td>

                    {/* Priority Badge */}
                    <td className="py-4 text-center">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getPriorityBadge(lead.priority)}`}>
                        {lead.priority}
                      </span>
                    </td>

                    {/* Pipeline Status badge */}
                    <td className="py-4 text-center">
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${getStatusBadge(lead.status)}`}>
                        {lead.status}
                      </span>
                    </td>

                    {/* Assigned Agent */}
                    <td className="py-4">
                      {lead.assignedTo ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold text-[10px]">
                            {lead.assignedTo.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-semibold text-xs text-slate-700 dark:text-slate-200">
                              {lead.assignedTo.name}
                            </span>
                            <span className="block text-[9px] text-slate-400 tracking-wider font-bold uppercase mt-0.5">
                              {lead.assignedTo.tier}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs italic font-medium">Unassigned Queue</span>
                      )}
                    </td>

                    {/* Created Date */}
                    <td className="py-4 pr-6 text-right text-slate-400 dark:text-slate-500 text-xs font-semibold">
                      {new Date(lead.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginated Footer */}
        {pagination.totalPages > 1 && (
          <div className="h-16 px-6 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
            <div>
              Showing <span className="font-bold text-slate-700 dark:text-slate-200">{leads.length}</span> of{' '}
              <span className="font-bold text-slate-700 dark:text-slate-200">{pagination.totalLeads}</span> leads
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-all active:scale-95"
              >
                <ChevronLeft size={16} />
              </button>
              
              <div className="text-xs font-bold px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-200">
                Page {page} of {pagination.totalPages}
              </div>

              <button
                onClick={() => setPage(prev => Math.min(pagination.totalPages, prev + 1))}
                disabled={page === pagination.totalPages}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-all active:scale-95"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL: CREATE LEAD (ADMINS) ================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
          <div className="max-w-md w-full glass-panel p-6 relative overflow-hidden animate-slide-up">
            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X size={18} />
            </button>

            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">Create Customer Lead</h3>
            <p className="text-xs text-slate-400 mb-6">Manually insert a lead and trigger the active distribution engine.</p>

            <form onSubmit={handleCreateLead} className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Customer Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newLead.name}
                  onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                  className="glass-input w-full"
                  placeholder="Sarah Connor"
                />
              </div>

              {/* Email & Phone grid */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={newLead.email}
                    onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                    className="glass-input w-full text-xs"
                    placeholder="sarah@skynet.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={newLead.phone}
                    onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                    className="glass-input w-full text-xs"
                    placeholder="+1 (555) 0199"
                  />
                </div>
              </div>

              {/* Source & Priority grid */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Capture Source
                  </label>
                  <select
                    value={newLead.source}
                    onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}
                    className="glass-input w-full cursor-pointer text-xs"
                  >
                    <option value="Website">Website Form</option>
                    <option value="Google Ads">Google Ads</option>
                    <option value="Referral">Direct Referral</option>
                    <option value="Partnership">Partnership</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Priority Level
                  </label>
                  <select
                    value={newLead.priority}
                    onChange={(e) => setNewLead({ ...newLead, priority: e.target.value })}
                    className="glass-input w-full cursor-pointer text-xs"
                  >
                    <option value="Low">Low Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="High">High Priority</option>
                  </select>
                </div>
              </div>

              {/* Initial notes */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Initial Comments / Notes
                </label>
                <textarea
                  value={newLead.notes}
                  onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                  rows={2}
                  className="glass-input w-full resize-none text-xs"
                  placeholder="Inquired about corporate service levels..."
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="glass-btn-secondary w-full py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="glass-btn-primary w-full py-2.5"
                >
                  {submitLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Add & Distribute</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CSV BATCH IMPORT (ADMINS) ================= */}
      {isCsvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
          <div className="max-w-md w-full glass-panel p-6 relative overflow-hidden animate-slide-up">
            <button
              onClick={() => { setIsCsvModalOpen(false); setCsvFile(null); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X size={18} />
            </button>

            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">CSV Batch Upload</h3>
            <p className="text-xs text-slate-400 mb-6">Upload lead list spreadsheet for automated sequential routing.</p>

            <form onSubmit={handleCsvImport} className="space-y-5">
              {/* Drag-n-drop Upload area */}
              <div
                onClick={() => fileInputRef.current.click()}
                className="border-2 border-dashed border-slate-300 dark:border-slate-800 hover:border-primary-500 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-900/10 transition-all duration-200"
              >
                <div className="w-12 h-12 bg-primary-50 dark:bg-primary-950/20 text-primary-500 rounded-xl flex items-center justify-center">
                  <FileSpreadsheet size={24} />
                </div>
                <div className="text-center">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {csvFile ? csvFile.name : 'Choose lead spreadsheet'}
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                    {csvFile ? `${Math.round(csvFile.size / 1024)} KB file ready` : 'Drag & drop file here or click to select'}
                  </p>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) setCsvFile(file);
                  }}
                />
              </div>

              {/* Mapping Notice */}
              <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-900/20 rounded-xl text-[10px] text-indigo-600 dark:text-indigo-400 leading-normal flex gap-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <div>
                  <strong>Mandatory headers:</strong> Column names must match: <code>name</code>, <code>email</code>, and <code>phone</code>. Priority will default to Medium if omitted.
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setIsCsvModalOpen(false); setCsvFile(null); }}
                  className="glass-btn-secondary w-full py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={csvLoading || !csvFile}
                  className="glass-btn-primary w-full py-2.5"
                >
                  {csvLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Process Batch Import</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leads;
