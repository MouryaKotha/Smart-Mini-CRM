import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/api';
import {
  ArrowLeft,
  Calendar,
  User,
  Mail,
  Phone,
  Tag,
  ClipboardList,
  MessageSquare,
  Clock,
  CheckCircle,
  XCircle,
  Send,
  AlertTriangle,
  UserCheck
} from 'lucide-react';

const LeadDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, showToast } = useAuth();
  const { refreshTrigger } = useSocket();
  const isAdmin = user?.role === 'admin';

  const [lead, setLead] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Edit details states
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    phone: '',
    source: '',
    priority: '',
    assignedTo: '',
  });

  // Comments feed states
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);

  const fetchLeadDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/leads/${id}`);
      if (response.data.success) {
        const leadData = response.data.lead;
        setLead(leadData);
        
        // Setup initial editing form data
        setEditForm({
          name: leadData.name,
          email: leadData.email,
          phone: leadData.phone,
          source: leadData.source,
          priority: leadData.priority,
          assignedTo: leadData.assignedTo?._id || '',
        });
      }
    } catch (error) {
      console.error('Error fetching lead details:', error);
      showToast('Error loading lead information. Redirecting...', 'danger');
      navigate('/leads');
    } finally {
      setLoading(false);
    }
  };

  const fetchAgentsList = async () => {
    if (!isAdmin) return;
    try {
      const response = await api.get('/agents');
      if (response.data.success) {
        // Only list active agents
        setAgents(response.data.agents.filter(a => a.isActive));
      }
    } catch (err) {
      console.error('Error fetching agents list:', err);
    }
  };

  useEffect(() => {
    fetchLeadDetails();
    fetchAgentsList();
  }, [id, refreshTrigger]);

  // Handle direct Status Stepper update clicks
  const handleStatusUpdate = async (newStatus) => {
    try {
      setUpdateLoading(true);
      const response = await api.put(`/leads/${id}`, { status: newStatus });
      if (response.data.success) {
        showToast(`Pipeline stage advanced to ${newStatus}`, 'success');
        setLead(response.data.lead);
      }
    } catch (error) {
      console.error('Error updating lead status:', error);
      showToast('Failed to update lead status', 'danger');
    } finally {
      setUpdateLoading(false);
    }
  };

  // Handle full Administrative updates
  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    try {
      setUpdateLoading(true);
      
      const payload = { ...editForm };
      // Map empty agent string to null
      if (payload.assignedTo === '') payload.assignedTo = null;

      const response = await api.put(`/leads/${id}`, payload);
      if (response.data.success) {
        showToast('Lead profile updated successfully', 'success');
        setLead(response.data.lead);
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Error updating lead fields:', error);
      showToast('Failed to save profile modifications', 'danger');
    } finally {
      setUpdateLoading(false);
    }
  };

  // Handle Adding Follow-up comments
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      setCommentLoading(true);
      const response = await api.post(`/leads/${id}/notes`, { text: commentText.trim() });
      if (response.data.success) {
        showToast('Comment appended to lead notes', 'success');
        setLead(response.data.lead);
        setCommentText('');
      }
    } catch (error) {
      console.error('Error adding comment:', error);
      showToast('Failed to submit comment note', 'danger');
    } finally {
      setCommentLoading(false);
    }
  };

  // Handle lead deletion (Admin only)
  const handleDeleteLead = async () => {
    if (!window.confirm(`Are you absolutely sure you want to permanently delete lead "${lead.name}"? This action is irreversible.`)) return;

    try {
      const response = await api.delete(`/leads/${id}`);
      if (response.data.success) {
        showToast(`Lead "${lead.name}" deleted successfully`, 'success');
        navigate('/leads');
      }
    } catch (error) {
      console.error('Lead deletion error:', error);
      showToast('Failed to delete lead', 'danger');
    }
  };

  // Visual formatting utilities
  const getPriorityBadgeColor = (p) => {
    switch (p) {
      case 'High': return 'text-danger-600 bg-danger-50 border-danger-200 dark:bg-danger-950/20 dark:text-danger-400 dark:border-danger-900/30';
      case 'Medium': return 'text-warning-600 bg-warning-50 border-warning-200 dark:bg-warning-950/20 dark:text-warning-400 dark:border-warning-900/30';
      case 'Low':
      default:
        return 'text-primary-600 bg-primary-50 border-primary-200 dark:bg-primary-950/20 dark:text-primary-400 dark:border-primary-900/30';
    }
  };

  const stagesList = ['New', 'Assigned', 'Contacted', 'Interested', 'Converted', 'Rejected'];

  if (loading) {
    return (
      <div className="space-y-6 pulse-skeleton">
        <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/4"></div>
        <div className="h-24 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Upper Navigation Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Link to="/leads" className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors font-semibold">
          <ArrowLeft size={16} />
          <span>Back to Leads Directory</span>
        </Link>
        
        {isAdmin && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="glass-btn-secondary py-2 px-4 text-xs font-semibold"
            >
              {isEditing ? 'Cancel Edit' : 'Edit Profile'}
            </button>
            <button
              onClick={handleDeleteLead}
              className="glass-btn-secondary py-2 px-4 text-xs font-semibold text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-950/20 border-danger-200 dark:border-danger-900/30"
            >
              Delete Lead
            </button>
          </div>
        )}
      </div>

      {/* ================= STAGE PROGRESSION PIPELINE SYSTEM (stepper) ================= */}
      <div className="glass-panel p-6">
        <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-5">
          Sales pipeline progress funnel
        </h3>
        
        <div className="flex flex-wrap items-center justify-between gap-4 relative">
          {stagesList.map((stage, idx) => {
            const currentIdx = stagesList.indexOf(lead.status);
            const isCompleted = currentIdx >= idx && lead.status !== 'Rejected';
            const isActive = lead.status === stage;
            const isRejected = lead.status === 'Rejected' && stage === 'Rejected';
            
            let btnClass = 'bg-slate-100 hover:bg-slate-200 text-slate-500 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-400';
            if (isActive) {
              btnClass = 'bg-primary-600 hover:bg-primary-700 text-white shadow-lg shadow-primary-600/20 scale-105';
              if (isRejected) btnClass = 'bg-danger-600 hover:bg-danger-700 text-white shadow-lg shadow-danger-600/20 scale-105';
            } else if (isCompleted) {
              btnClass = 'bg-success-100 hover:bg-success-200 text-success-700 dark:bg-success-950/40 dark:text-success-400 dark:hover:bg-success-950/60';
            }

            return (
              <button
                key={stage}
                onClick={() => handleStatusUpdate(stage)}
                disabled={updateLoading || lead.status === 'Converted' || lead.status === 'Rejected'}
                className={`flex-1 min-w-[100px] text-xs font-bold py-3 px-4 rounded-xl border border-transparent transition-all duration-300 active:scale-95 disabled:pointer-events-none ${btnClass}`}
              >
                <div className="flex items-center justify-center gap-1.5">
                  {stage === 'Converted' && <CheckCircle size={14} />}
                  {stage === 'Rejected' && <XCircle size={14} />}
                  <span>{stage}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Double Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ================= LEFT COLUMN: CUSTOMER PROFILE & EDITOR ================= */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-6">
              <ClipboardList size={18} className="text-primary-500" />
              Customer Information Profile
            </h3>

            {isEditing ? (
              /* Administrative Edit Form */
              <form onSubmit={handleUpdateSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Customer Full Name</label>
                    <input
                      type="text"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="glass-input w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                    <input
                      type="email"
                      required
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      className="glass-input w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="glass-input w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Lead Source</label>
                    <input
                      type="text"
                      required
                      value={editForm.source}
                      onChange={(e) => setEditForm({ ...editForm, source: e.target.value })}
                      className="glass-input w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Priority Level</label>
                    <select
                      value={editForm.priority}
                      onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                      className="glass-input w-full cursor-pointer"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Assigned Agent</label>
                    <select
                      value={editForm.assignedTo}
                      onChange={(e) => setEditForm({ ...editForm, assignedTo: e.target.value })}
                      className="glass-input w-full cursor-pointer"
                    >
                      <option value="">Unassigned Queue</option>
                      {agents.map((agent) => (
                        <option key={agent._id} value={agent._id}>
                          {agent.name} ({agent.tier} - Workload: {agent.activeWorkload})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="glass-btn-secondary w-full py-2.5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updateLoading}
                    className="glass-btn-primary w-full py-2.5"
                  >
                    {updateLoading ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <span>Save Modifications</span>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              /* Premium Read-Only Profile View */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-4">
                  {/* Name field */}
                  <div className="flex gap-3 text-sm">
                    <User className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={17} />
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Customer Name</p>
                      <p className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5 text-base">{lead.name}</p>
                    </div>
                  </div>

                  {/* Email field */}
                  <div className="flex gap-3 text-sm">
                    <Mail className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={17} />
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Email Address</p>
                      <a href={`mailto:${lead.email}`} className="font-semibold text-primary-500 hover:text-primary-600 dark:hover:text-primary-400 mt-0.5 block">
                        {lead.email}
                      </a>
                    </div>
                  </div>

                  {/* Phone field */}
                  <div className="flex gap-3 text-sm">
                    <Phone className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={17} />
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Phone Number</p>
                      <a href={`tel:${lead.phone}`} className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5 block hover:text-primary-500">
                        {lead.phone}
                      </a>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Source field */}
                  <div className="flex gap-3 text-sm">
                    <Tag className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={17} />
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Acquisition Source</p>
                      <p className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5">{lead.source}</p>
                    </div>
                  </div>

                  {/* Priority level */}
                  <div className="flex gap-3 text-sm">
                    <AlertTriangle className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={17} />
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-sans">Priority Level</p>
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border mt-1.5 ${getPriorityBadgeColor(lead.priority)}`}>
                        {lead.priority} Priority
                      </span>
                    </div>
                  </div>

                  {/* Assigned Agent info */}
                  <div className="flex gap-3 text-sm">
                    <UserCheck className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" size={17} />
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Assigned Agent</p>
                      {lead.assignedTo ? (
                        <div className="flex items-center gap-2 mt-1.5">
                          <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold text-[10px]">
                            {lead.assignedTo.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-xs text-slate-700 dark:text-slate-200">
                              {lead.assignedTo.name}
                            </span>
                            <span className="block text-[8px] text-slate-400 tracking-wider font-extrabold uppercase leading-none mt-0.5">
                              {lead.assignedTo.tier} Agent
                            </span>
                          </div>
                        </div>
                      ) : (
                        <span className="inline-block text-xs font-semibold text-slate-400 italic mt-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                          Unassigned Queue
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ================= NOTES / COMMENTS FEED MODULE ================= */}
          <div className="glass-panel p-6 space-y-6">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <MessageSquare size={18} className="text-primary-500" />
              Agent Follow-up Comments ({lead.notes.length})
            </h3>

            {/* Note input field */}
            <form onSubmit={handleAddComment} className="flex gap-3 items-end">
              <div className="flex-1">
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  rows={2}
                  className="glass-input w-full resize-none leading-relaxed text-xs"
                  placeholder="Record an interaction, notes from call, or client follow-ups..."
                  required
                />
              </div>
              <button
                type="submit"
                disabled={commentLoading || !commentText.trim()}
                className="glass-btn-primary p-3 rounded-xl aspect-square shrink-0"
                title="Send note"
              >
                {commentLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Send size={16} />
                )}
              </button>
            </form>

            {/* Comments List */}
            <div className="space-y-4">
              {lead.notes.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs italic">
                  No notes recorded for this customer yet. Add a comment above to log follow-ups.
                </div>
              ) : (
                [...lead.notes].reverse().map((note) => (
                  <div key={note._id} className="p-4 rounded-2xl border border-slate-200/50 bg-slate-50/30 dark:border-slate-800/40 dark:bg-slate-900/10 text-xs flex gap-3 items-start">
                    <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 font-bold flex items-center justify-center shrink-0">
                      {note.createdBy ? note.createdBy.name.charAt(0).toUpperCase() : 'S'}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {note.createdBy ? note.createdBy.name : 'System'}
                        </span>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1 font-medium">
                          <Calendar size={11} />
                          {new Date(note.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })} at{' '}
                          {new Date(note.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-350 leading-relaxed font-medium">
                        {note.text}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: CHRONOLOGICAL ACTIVITY AUDIT TIMELINE ================= */}
        <div className="glass-panel p-6 flex flex-col h-fit max-h-[700px]">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-6">
            <Clock size={18} className="text-indigo-500 animate-pulse" />
            Lead Timeline Audit
          </h3>

          <div className="flex-1 overflow-y-auto space-y-5 pr-1 relative pl-4 border-l border-slate-200 dark:border-slate-800/80">
            {lead.history.map((event, idx) => (
              <div key={event._id} className="relative text-xs">
                {/* Node bullet */}
                <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700 border-2 border-white dark:border-slate-900 ring-2 ring-slate-100 dark:ring-slate-950 group-hover:scale-110"></div>
                
                <div>
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wide text-[10px]">
                      {event.action.replace('_', ' ')}
                    </span>
                    <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium">
                      {new Date(event.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  
                  <p className="text-slate-500 dark:text-slate-400 mt-1 leading-normal font-sans">
                    {event.description}
                  </p>
                  
                  {event.performedBy && (
                    <span className="block text-[9px] text-slate-400/85 font-normal mt-0.5">
                      by {event.performedBy.name}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeadDetails;
