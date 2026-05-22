const User = require('../models/User');
const Lead = require('../models/Lead');
const ActivityLog = require('../models/ActivityLog');
const LeadAssignmentService = require('../services/leadAssignmentService');

/**
 * @desc    Get all agents with active workload & conversion stats
 * @route   GET /api/agents
 * @access  Private (Admin only or shared with role guard)
 */
exports.getAgents = async (req, res) => {
  try {
    const agents = await User.find({ role: 'agent' }).sort({ name: 1 });

    const agentsWithStats = [];

    for (const agent of agents) {
      // Calculate current active workload (Assigned, Contacted, Interested leads)
      const activeWorkload = await Lead.countDocuments({
        assignedTo: agent._id,
        status: { $in: ['Assigned', 'Contacted', 'Interested'] }
      });

      // Calculate overall counts
      const totalAssigned = agent.conversionStats.totalAssignedCount;
      const converted = agent.conversionStats.convertedCount;
      const conversionRate = totalAssigned > 0 
        ? Math.round((converted / totalAssigned) * 100) 
        : 0;

      agentsWithStats.push({
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        role: agent.role,
        isActive: agent.isActive,
        tier: agent.tier,
        lastAssignedAt: agent.lastAssignedAt,
        activeWorkload,
        conversionStats: {
          convertedCount: converted,
          totalAssignedCount: totalAssigned,
          conversionRate,
        }
      });
    }

    res.json({
      success: true,
      count: agentsWithStats.length,
      agents: agentsWithStats,
    });
  } catch (error) {
    console.error('Get Agents Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while loading agents. ' + error.message,
    });
  }
};

/**
 * @desc    Add a new agent (duplicate of register but admin specific)
 * @route   POST /api/agents
 * @access  Private (Admin only)
 */
exports.createAgent = async (req, res) => {
  try {
    const { name, email, password, tier } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password',
      });
    }

    const agentExists = await User.findOne({ email });
    if (agentExists) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists',
      });
    }

    const agent = await User.create({
      name,
      email,
      password,
      role: 'agent',
      tier: tier || 'Junior',
      isActive: true,
    });

    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      actionType: 'AGENT_CREATED',
      details: `Agent "${agent.name}" (${agent.email}) created as a ${agent.tier} Sales Agent.`,
      metadata: { agentId: agent._id }
    });

    res.status(201).json({
      success: true,
      agent: {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        role: agent.role,
        tier: agent.tier,
        isActive: agent.isActive,
      }
    });
  } catch (error) {
    console.error('Create Agent Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during agent creation. ' + error.message,
    });
  }
};

/**
 * @desc    Edit agent profile / active status / experience tier
 * @route   PUT /api/agents/:id
 * @access  Private (Admin only)
 */
exports.updateAgent = async (req, res) => {
  try {
    const { name, email, isActive, tier } = req.body;

    const agent = await User.findById(req.params.id);

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found',
      });
    }

    const prevActive = agent.isActive;
    const prevTier = agent.tier;

    if (name) agent.name = name;
    if (email) agent.email = email;
    if (isActive !== undefined) agent.isActive = isActive;
    if (tier) agent.tier = tier;

    await agent.save();

    // Log updates
    if (prevActive !== agent.isActive || prevTier !== agent.tier) {
      let desc = `Agent "${agent.name}" configuration updated: `;
      if (prevActive !== agent.isActive) desc += `Status changed to ${agent.isActive ? 'Active' : 'Inactive'}. `;
      if (prevTier !== agent.tier) desc += `Tier changed from ${prevTier} to ${agent.tier}.`;

      await ActivityLog.create({
        user: req.user._id,
        userName: req.user.name,
        actionType: 'SETTINGS_UPDATE',
        details: desc,
        metadata: { agentId: agent._id, activeState: agent.isActive, tier: agent.tier }
      });
    }

    res.json({
      success: true,
      agent: {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        role: agent.role,
        tier: agent.tier,
        isActive: agent.isActive,
      }
    });
  } catch (error) {
    console.error('Update Agent Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating agent. ' + error.message,
    });
  }
};

/**
 * @desc    Delete agent and safely reassign their active leads
 * @route   DELETE /api/agents/:id
 * @access  Private (Admin only)
 */
exports.deleteAgent = async (req, res) => {
  try {
    const agent = await User.findById(req.params.id);

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found',
      });
    }

    if (agent.role !== 'agent') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete administrative users through agent endpoint',
      });
    }

    const agentName = agent.name;
    const agentId = agent._id;

    // Fetch all active leads assigned to this agent
    const activeLeads = await Lead.find({
      assignedTo: agentId,
      status: { $in: ['Assigned', 'Contacted', 'Interested'] }
    });

    console.log(`Deleting Agent ${agentName}. Re-routing ${activeLeads.length} active leads.`);

    // Delete agent from user collection
    await agent.deleteOne();

    // Re-route orphaned leads
    for (const lead of activeLeads) {
      lead.assignedTo = null;
      lead.status = 'New';
      lead.history.push({
        action: 'ASSIGNED',
        description: `Lead unassigned due to deletion of Agent "${agentName}"`,
        performedBy: req.user._id,
      });

      await lead.save();

      // Trigger redistribution immediately for this lead!
      await LeadAssignmentService.distributeLead(lead);
    }

    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      actionType: 'LEAD_DELETED',
      details: `Deleted Agent "${agentName}" and automatically redistributed ${activeLeads.length} active leads.`,
      metadata: { agentName, deletedAgentId: agentId, redistributedCount: activeLeads.length }
    });

    res.json({
      success: true,
      message: `Agent "${agentName}" successfully deleted. ${activeLeads.length} active leads redistributed.`,
    });

  } catch (error) {
    console.error('Delete Agent Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during agent deletion. ' + error.message,
    });
  }
};
