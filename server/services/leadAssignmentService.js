const User = require('../models/User');
const Lead = require('../models/Lead');
const ActivityLog = require('../models/ActivityLog');
const SystemSetting = require('../models/SystemSetting');
const { getIO } = require('../config/socket');

/**
 * Intelligent Lead Distribution Engine
 */
class LeadAssignmentService {
  /**
   * Distribute a lead automatically based on the active system setting
   * @param {Object} lead - Mongoose Lead document
   * @param {Object} session - Mongoose session if running in transaction (optional)
   */
  static async distributeLead(lead, session = null) {
    try {
      // 1. Fetch assignment settings
      let setting = await SystemSetting.findOne({ key: 'assignment_config' }).session(session);
      if (!setting) {
        // Initialize default setting if not present
        setting = new SystemSetting();
        await setting.save({ session });
      }

      if (!setting.isAutoDistributionEnabled) {
        console.log(`Auto distribution is disabled. Lead ${lead._id} will remain unassigned.`);
        return lead;
      }

      // 2. Fetch all active agents
      const activeAgents = await User.find({ role: 'agent', isActive: true }).session(session);

      if (activeAgents.length === 0) {
        console.log('No active agents available in the system.');
        
        // Log warning in activity logs
        await ActivityLog.create([{
          actionType: 'LEAD_ASSIGNED',
          details: `Lead "${lead.name}" (${lead.priority} Priority) could not be assigned automatically. Reason: No active agents available in the system.`,
          metadata: { leadId: lead._id, priority: lead.priority }
        }], { session });

        // Lead remains 'New' and unassigned
        return lead;
      }

      let chosenAgent = null;
      const algorithm = setting.currentAlgorithm;

      console.log(`Running Lead Distribution Engine. Algorithm: ${algorithm}, Lead Priority: ${lead.priority}`);

      if (algorithm === 'ROUND_ROBIN') {
        chosenAgent = await this.runRoundRobin(activeAgents, session);
      } else if (algorithm === 'WORKLOAD_BALANCING') {
        chosenAgent = await this.runWorkloadBalancing(activeAgents, session);
      } else if (algorithm === 'PRIORITY_BASED') {
        chosenAgent = await this.runPriorityBased(lead, activeAgents, session);
      } else {
        // Fallback to Round Robin
        chosenAgent = await this.runRoundRobin(activeAgents, session);
      }

      if (!chosenAgent) {
        console.log('Lead assignment engine returned null agent.');
        return lead;
      }

      // 3. Perform assignment
      lead.assignedTo = chosenAgent._id;
      lead.status = 'Assigned';
      
      // Add record to lead's history
      lead.history.push({
        action: 'ASSIGNED',
        description: `Lead automatically assigned to agent ${chosenAgent.name} via ${algorithm} algorithm`,
        performedBy: null,
      });

      await lead.save({ session });

      // 4. Update Agent metrics
      chosenAgent.lastAssignedAt = new Date();
      chosenAgent.conversionStats.totalAssignedCount += 1;
      await chosenAgent.save({ session });

      // 5. Create general Activity Log
      await ActivityLog.create([{
        actionType: 'LEAD_ASSIGNED',
        details: `Lead "${lead.name}" successfully assigned to agent "${chosenAgent.name}" using ${algorithm} algorithm.`,
        metadata: {
          leadId: lead._id,
          agentId: chosenAgent._id,
          agentName: chosenAgent.name,
          algorithm
        }
      }], { session });

      // 6. Broadcast Realtime Socket.IO Notifications
      const io = getIO();
      
      // Notify the specific agent in their room
      io.to(`user_${chosenAgent._id}`).emit('new_lead_assigned', {
        message: `A new ${lead.priority} priority lead "${lead.name}" has been assigned to you!`,
        leadId: lead._id,
        leadName: lead.name,
        priority: lead.priority,
      });

      // Notify all admins about the new assignment and updated activity
      io.to('admins').emit('lead_distributed', {
        leadId: lead._id,
        leadName: lead.name,
        agentId: chosenAgent._id,
        agentName: chosenAgent.name,
        algorithm,
      });

      io.to('admins').emit('dashboard_kpi_update');

      console.log(`Lead ${lead._id} successfully assigned to agent ${chosenAgent.name}`);
      return lead;

    } catch (error) {
      console.error('Error during automatic lead distribution:', error);
      // Don't crash, return lead in current state
      return lead;
    }
  }

  /**
   * Round Robin: Pick agent with the oldest lastAssignedAt timestamp
   */
  static async runRoundRobin(agents, session = null) {
    // Sort agents: oldest lastAssignedAt first.
    // If lastAssignedAt is null, it should be treated as the oldest.
    const sorted = [...agents].sort((a, b) => {
      if (!a.lastAssignedAt) return -1;
      if (!b.lastAssignedAt) return 1;
      return new Date(a.lastAssignedAt) - new Date(b.lastAssignedAt);
    });

    return sorted[0];
  }

  /**
   * Workload Balancing: Pick agent with the least number of active leads.
   * Active leads are leads with status Assigned, Contacted, or Interested.
   */
  static async runWorkloadBalancing(agents, session = null) {
    const workloads = [];

    for (const agent of agents) {
      const activeLeadsCount = await Lead.countDocuments({
        assignedTo: agent._id,
        status: { $in: ['Assigned', 'Contacted', 'Interested'] }
      }).session(session);

      workloads.push({
        agent,
        activeCount: activeLeadsCount,
        lastAssignedAt: agent.lastAssignedAt ? new Date(agent.lastAssignedAt).getTime() : 0
      });
    }

    // Sort: least active leads first. If tied, oldest lastAssignedAt first.
    workloads.sort((a, b) => {
      if (a.activeCount !== b.activeCount) {
        return a.activeCount - b.activeCount;
      }
      return a.lastAssignedAt - b.lastAssignedAt;
    });

    return workloads[0].agent;
  }

  /**
   * Priority-Based: High priority leads go to Senior agents.
   * Medium/Low priority leads go to any agent based on workload.
   */
  static async runPriorityBased(lead, agents, session = null) {
    if (lead.priority === 'High') {
      // Filter senior agents
      const seniorAgents = agents.filter(agent => agent.tier === 'Senior');

      if (seniorAgents.length > 0) {
        console.log(`Priority-Based routing: High priority lead going to Senior Agent among ${seniorAgents.length} seniors.`);
        // Workload balance among senior agents
        return this.runWorkloadBalancing(seniorAgents, session);
      } else {
        console.log('Priority-Based routing: Lead is High priority, but no active Senior Agents available. Falling back to all agents.');
        // Fallback to all agents workload balancing
        return this.runWorkloadBalancing(agents, session);
      }
    } else {
      // Medium or Low priority go to all active agents using workload balancing
      return this.runWorkloadBalancing(agents, session);
    }
  }
}

module.exports = LeadAssignmentService;
