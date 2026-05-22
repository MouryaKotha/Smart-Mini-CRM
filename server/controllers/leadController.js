const Lead = require('../models/Lead');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const LeadAssignmentService = require('../services/leadAssignmentService');
const { getIO } = require('../config/socket');

/**
 * @desc    Get all leads (Admin: all, Agent: assigned only)
 * @route   GET /api/leads
 * @access  Private
 */
exports.getLeads = async (req, res) => {
  try {
    const { status, priority, source, search, sort, page = 1, limit = 10 } = req.query;

    const query = {};

    // 1. Role-based access restriction
    if (req.user.role === 'agent') {
      query.assignedTo = req.user._id;
    } else if (req.user.role === 'admin' && req.query.assignedTo) {
      query.assignedTo = req.query.assignedTo;
    }

    // 2. Apply Filters
    if (status && status !== 'All') {
      query.status = status;
    }
    if (priority && priority !== 'All') {
      query.priority = priority;
    }
    if (source && source !== 'All') {
      query.source = source;
    }

    // 3. Search Filter (debounced on frontend, handles Name, Email, Phone, Source)
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { source: { $regex: search, $options: 'i' } },
      ];
    }

    // 4. Sort Config
    let sortQuery = { createdAt: -1 }; // Default: Newest first
    if (sort) {
      if (sort === 'oldest') sortQuery = { createdAt: 1 };
      else if (sort === 'name-asc') sortQuery = { name: 1 };
      else if (sort === 'name-desc') sortQuery = { name: -1 };
      else if (sort === 'priority-high') {
        // High -> Medium -> Low
        sortQuery = { priority: -1 }; // Custom sort can be processed in aggregation, or simple index
      }
    }

    // 5. Pagination Execution
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const totalLeads = await Lead.countDocuments(query);
    const leads = await Lead.find(query)
      .populate('assignedTo', 'name email role tier')
      .sort(sortQuery)
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      count: leads.length,
      pagination: {
        totalLeads,
        totalPages: Math.ceil(totalLeads / limitNum),
        currentPage: pageNum,
        limit: limitNum,
      },
      leads,
    });
  } catch (error) {
    console.error('Get Leads Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching leads. ' + error.message,
    });
  }
};

/**
 * @desc    Create a new lead
 * @route   POST /api/leads
 * @access  Private (Admin only)
 */
exports.createLead = async (req, res) => {
  try {
    const { name, email, phone, source, priority, notes } = req.body;

    if (!name || !email || !phone || !source) {
      return res.status(400).json({
        success: false,
        message: 'Please provide customer name, email, phone number, and source',
      });
    }

    // Create lead in unassigned state
    const lead = new Lead({
      name,
      email,
      phone,
      source,
      priority: priority || 'Medium',
      status: 'New',
    });

    // Handle initial note if provided
    if (notes) {
      lead.notes.push({
        text: notes,
        createdBy: req.user._id,
      });
      lead.history.push({
        action: 'NOTE_ADDED',
        description: `Initial note added: "${notes}"`,
        performedBy: req.user._id,
      });
    }

    await lead.save();

    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      actionType: 'LEAD_CREATED',
      details: `Manual lead created: "${lead.name}" (${lead.priority} priority)`,
      metadata: { leadId: lead._id }
    });

    // Run Automatic distribution engine!
    const distributedLead = await LeadAssignmentService.distributeLead(lead);

    // Fetch lead with fully populated assignedTo details to return to frontend
    const fullyPopulatedLead = await Lead.findById(distributedLead._id)
      .populate('assignedTo', 'name email role tier')
      .populate('notes.createdBy', 'name')
      .populate('history.performedBy', 'name');

    res.status(201).json({
      success: true,
      lead: fullyPopulatedLead,
    });
  } catch (error) {
    console.error('Create Lead Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during lead creation. ' + error.message,
    });
  }
};

/**
 * @desc    Get lead by ID
 * @route   GET /api/leads/:id
 * @access  Private
 */
exports.getLeadById = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id)
      .populate('assignedTo', 'name email role tier')
      .populate('notes.createdBy', 'name email role')
      .populate('history.performedBy', 'name email role');

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    // Guard: Agent can only view their own leads
    if (req.user.role === 'agent' && lead.assignedTo && lead.assignedTo._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this lead details',
      });
    }

    res.json({
      success: true,
      lead,
    });
  } catch (error) {
    console.error('Get Lead ID Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching lead details. ' + error.message,
    });
  }
};

/**
 * @desc    Update lead details (Admin: any, Agent: status & notes only)
 * @route   PUT /api/leads/:id
 * @access  Private
 */
exports.updateLead = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    // Guard: Agent check
    if (req.user.role === 'agent' && (!lead.assignedTo || lead.assignedTo.toString() !== req.user._id.toString())) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to modify this lead',
      });
    }

    const originalStatus = lead.status;
    const originalAssignedTo = lead.assignedTo ? lead.assignedTo.toString() : null;

    if (req.user.role === 'admin') {
      // Admins can update any field
      const { name, email, phone, source, priority, status, assignedTo } = req.body;

      if (name) lead.name = name;
      if (email) lead.email = email;
      if (phone) lead.phone = phone;
      if (source) lead.source = source;
      if (priority) lead.priority = priority;
      
      // Update assignedTo if specified
      if (assignedTo !== undefined) {
        if (assignedTo === null || assignedTo === '') {
          lead.assignedTo = null;
          if (lead.status === 'Assigned') lead.status = 'New';
        } else {
          lead.assignedTo = assignedTo;
          if (lead.status === 'New') lead.status = 'Assigned';
        }
      }

      if (status) lead.status = status;

    } else {
      // Agents can only update status
      const { status } = req.body;
      if (status) {
        lead.status = status;
      }
    }

    // Log History checkpoints for changes
    if (lead.status !== originalStatus) {
      lead.history.push({
        action: 'STATUS_CHANGE',
        description: `Lead status updated from "${originalStatus}" to "${lead.status}"`,
        performedBy: req.user._id,
      });

      // Business Logic: If status transitions to Converted / Rejected, update agent performance!
      if (lead.assignedTo) {
        const agent = await User.findById(lead.assignedTo);
        if (agent) {
          if (lead.status === 'Converted' && originalStatus !== 'Converted') {
            agent.conversionStats.convertedCount += 1;
            await agent.save();
          } else if (originalStatus === 'Converted' && lead.status !== 'Converted') {
            agent.conversionStats.convertedCount = Math.max(0, agent.conversionStats.convertedCount - 1);
            await agent.save();
          }
        }
      }

      await ActivityLog.create({
        user: req.user._id,
        userName: req.user.name,
        actionType: 'LEAD_STATUS_UPDATE',
        details: `Lead "${lead.name}" status changed from "${originalStatus}" to "${lead.status}" by ${req.user.name}`,
        metadata: { leadId: lead._id, originalStatus, newStatus: lead.status }
      });
    }

    const currentAssignedStr = lead.assignedTo ? lead.assignedTo.toString() : null;
    if (currentAssignedStr !== originalAssignedTo) {
      let desc = '';
      if (!currentAssignedStr) {
        desc = 'Lead unassigned';
      } else {
        const newAgent = await User.findById(lead.assignedTo);
        desc = `Lead reassigned to agent ${newAgent ? newAgent.name : 'Unknown'}`;
        
        // Update new agent statistics
        if (newAgent) {
          newAgent.conversionStats.totalAssignedCount += 1;
          newAgent.lastAssignedAt = new Date();
          await newAgent.save();
        }
      }

      lead.history.push({
        action: 'ASSIGNED',
        description: desc,
        performedBy: req.user._id,
      });

      await ActivityLog.create({
        user: req.user._id,
        userName: req.user.name,
        actionType: 'LEAD_ASSIGNED',
        details: `Lead "${lead.name}" reassignment: ${desc} by Admin ${req.user.name}`,
        metadata: { leadId: lead._id, prevAgentId: originalAssignedTo, newAgentId: currentAssignedStr }
      });

      // Send realtime notification if reassigned to an agent
      if (currentAssignedStr) {
        getIO().to(`user_${currentAssignedStr}`).emit('new_lead_assigned', {
          message: `A lead "${lead.name}" has been manually reassigned to you!`,
          leadId: lead._id,
          leadName: lead.name,
          priority: lead.priority,
        });
      }
    }

    await lead.save();

    // Trigger realtime updates for dashboard
    getIO().to('admins').emit('dashboard_kpi_update');

    const fullyPopulatedLead = await Lead.findById(lead._id)
      .populate('assignedTo', 'name email role tier')
      .populate('notes.createdBy', 'name')
      .populate('history.performedBy', 'name');

    res.json({
      success: true,
      lead: fullyPopulatedLead,
    });

  } catch (error) {
    console.error('Update Lead Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating lead details. ' + error.message,
    });
  }
};

/**
 * @desc    Delete a lead
 * @route   DELETE /api/leads/:id
 * @access  Private (Admin only)
 */
exports.deleteLead = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    await lead.deleteOne();

    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      actionType: 'LEAD_DELETED',
      details: `Lead "${lead.name}" was permanently deleted by Admin "${req.user.name}"`,
      metadata: { leadName: lead.name, email: lead.email }
    });

    getIO().to('admins').emit('dashboard_kpi_update');

    res.json({
      success: true,
      message: `Lead "${lead.name}" successfully deleted`,
    });
  } catch (error) {
    console.error('Delete Lead Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during lead deletion. ' + error.message,
    });
  }
};

/**
 * @desc    Add comment/note to a lead
 * @route   POST /api/leads/:id/notes
 * @access  Private
 */
exports.addNote = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Note text cannot be empty',
      });
    }

    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    // Guard: Agent check
    if (req.user.role === 'agent' && (!lead.assignedTo || lead.assignedTo.toString() !== req.user._id.toString())) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add comments to this lead',
      });
    }

    // Push notes and history log
    lead.notes.push({
      text,
      createdBy: req.user._id,
    });

    lead.history.push({
      action: 'NOTE_ADDED',
      description: `Comment added by ${req.user.name}: "${text.length > 50 ? text.substring(0, 50) + '...' : text}"`,
      performedBy: req.user._id,
    });

    await lead.save();

    const fullyPopulatedLead = await Lead.findById(lead._id)
      .populate('assignedTo', 'name email role tier')
      .populate('notes.createdBy', 'name')
      .populate('history.performedBy', 'name');

    res.status(201).json({
      success: true,
      lead: fullyPopulatedLead,
    });
  } catch (error) {
    console.error('Add Note Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error adding note to lead. ' + error.message,
    });
  }
};

/**
 * @desc    Import leads in batch from a CSV string
 * @route   POST /api/leads/import-csv
 * @access  Private (Admin only)
 */
exports.importCSV = async (req, res) => {
  try {
    const { csvString } = req.body;

    if (!csvString) {
      return res.status(400).json({
        success: false,
        message: 'Please provide CSV file text content in raw body key `csvString`',
      });
    }

    const csv = require('csv-parser');
    const { Readable } = require('stream');

    const results = [];
    const stream = Readable.from(csvString);

    await new Promise((resolve, reject) => {
      stream
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', resolve)
        .on('error', reject);
    });

    if (results.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'The uploaded CSV file contains no parsed rows or is headers-only.',
      });
    }

    let successCount = 0;
    let failCount = 0;
    const failures = [];

    // Parse & Validate records, store in DB, run distribution engine
    for (let i = 0; i < results.length; i++) {
      const row = results[i];
      const rowNum = i + 2; // Row index is 0-based, +1 for 1-indexed, +1 for CSV header offset.

      // Standard CSV Column Names: name, email, phone, source, priority
      // Let's perform robust header mapping handles uppercase or spacing
      const name = row.name || row.Name || row['Customer Name'] || row['customer name'];
      const email = row.email || row.Email || row['Customer Email'] || row['customer email'];
      const phone = row.phone || row.Phone || row['Customer Phone'] || row['customer phone'];
      const source = row.source || row.Source || row['Lead Source'] || row['lead source'] || 'CSV Import';
      let priority = row.priority || row.Priority || row['Priority Level'] || 'Medium';

      // Clean priority
      if (priority) {
        priority = priority.trim();
        priority = priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase();
        if (!['Low', 'Medium', 'High'].includes(priority)) {
          priority = 'Medium';
        }
      }

      if (!name || !email || !phone) {
        failCount++;
        failures.push(`Row ${rowNum}: Missing mandatory contact details (Name, Email, or Phone)`);
        continue;
      }

      // Basic regex check
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        failCount++;
        failures.push(`Row ${rowNum}: Invalid customer email format "${email}"`);
        continue;
      }

      try {
        const lead = new Lead({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          source: source.trim(),
          priority,
          status: 'New',
        });

        await lead.save();
        
        // Auto assign newly created lead!
        await LeadAssignmentService.distributeLead(lead);

        successCount++;
      } catch (err) {
        failCount++;
        failures.push(`Row ${rowNum}: Database storage error: ${err.message}`);
      }
    }

    // Log the CSV Import audit trace
    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      actionType: 'CSV_IMPORT',
      details: `CSV Batch Import completed: ${successCount} leads imported successfully, ${failCount} rejected.`,
      metadata: { successCount, failCount, totalRows: results.length }
    });

    getIO().to('admins').emit('dashboard_kpi_update');

    res.json({
      success: true,
      message: `CSV Batch Import complete. Successfully imported: ${successCount} leads. Failures: ${failCount}`,
      summary: {
        totalRowsProcessed: results.length,
        importedCount: successCount,
        rejectedCount: failCount,
      },
      failures,
    });

  } catch (error) {
    console.error('CSV Batch Import Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error processing CSV file import. ' + error.message,
    });
  }
};

/**
 * @desc    Export leads matching query to downloadable CSV file
 * @route   GET /api/leads/export-csv
 * @access  Private (Admin only)
 */
exports.exportCSV = async (req, res) => {
  try {
    const { status, priority, source, search } = req.query;

    const query = {};

    if (status && status !== 'All') query.status = status;
    if (priority && priority !== 'All') query.priority = priority;
    if (source && source !== 'All') query.source = source;

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { source: { $regex: search, $options: 'i' } },
      ];
    }

    const leads = await Lead.find(query)
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });

    // Build standard CSV content manually to guarantee absolute safety and robust parsing
    let csvContent = 'Customer Name,Email Address,Phone Number,Lead Source,Priority Level,Pipeline Status,Assigned Agent,Created Timestamp\r\n';

    leads.forEach((lead) => {
      // Helper to escape double quotes and wrap in quotes if commas exist
      const escapeField = (val) => {
        if (val === null || val === undefined) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      };

      const name = escapeField(lead.name);
      const email = escapeField(lead.email);
      const phone = escapeField(lead.phone);
      const leadSource = escapeField(lead.source);
      const priority = escapeField(lead.priority);
      const status = escapeField(lead.status);
      const agent = escapeField(lead.assignedTo ? lead.assignedTo.name : 'Unassigned');
      const timestamp = escapeField(lead.createdAt.toISOString());

      csvContent += `${name},${email},${phone},${leadSource},${priority},${status},${agent},${timestamp}\r\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=leads_export.csv');
    res.status(200).send(csvContent);

  } catch (error) {
    console.error('Export CSV Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error generating downloadable CSV file. ' + error.message,
    });
  }
};
