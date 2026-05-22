const Lead = require('../models/Lead');
const User = require('../models/User');

/**
 * @desc    Get dashboard metrics / overview KPIs
 * @route   GET /api/analytics/overview
 * @access  Private
 */
exports.getOverview = async (req, res) => {
  try {
    const isAgent = req.user.role === 'agent';
    const agentId = req.user._id;

    // Base filters
    const filter = isAgent ? { assignedTo: agentId } : {};

    // 1. Total Leads
    const totalLeads = await Lead.countDocuments(filter);

    // 2. Converted Leads
    const convertedLeads = await Lead.countDocuments({ ...filter, status: 'Converted' });

    // 3. Rejected Leads
    const rejectedLeads = await Lead.countDocuments({ ...filter, status: 'Rejected' });

    // 4. Active Leads (Assigned, Contacted, Interested)
    const activeLeads = await Lead.countDocuments({ 
      ...filter, 
      status: { $in: ['Assigned', 'Contacted', 'Interested'] } 
    });

    // 5. New/Pending Leads
    const pendingLeads = await Lead.countDocuments({
      ...filter,
      status: { $in: ['New', 'Assigned', 'Contacted', 'Interested'] }
    });

    // 6. Total Agents count (Only for Admin dashboard context)
    const totalAgents = isAgent ? 0 : await User.countDocuments({ role: 'agent' });

    // 7. Conversion Rate Calculation
    const closedCount = convertedLeads + rejectedLeads;
    const conversionRate = totalLeads > 0 
      ? Math.round((convertedLeads / totalLeads) * 100) 
      : 0;

    res.json({
      success: true,
      data: {
        totalLeads,
        totalAgents,
        convertedLeads,
        pendingLeads,
        activeLeads,
        rejectedLeads,
        conversionRate,
      }
    });

  } catch (error) {
    console.error('Analytics Overview Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error loading KPI summary. ' + error.message,
    });
  }
};

/**
 * @desc    Get deep analytics charts datasets
 * @route   GET /api/analytics/conversion
 * @access  Private
 */
exports.getConversionStats = async (req, res) => {
  try {
    const isAgent = req.user.role === 'agent';
    const agentId = req.user._id;

    const matchQuery = isAgent ? { assignedTo: agentId } : {};

    // 1. Monthly Lead Volume (Last 6 Months Trend)
    const monthlyTrend = await Lead.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 },
          converted: {
            $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] }
          }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 6 }
    ]);

    const formattedMonthlyTrend = monthlyTrend.map(item => {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return {
        month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
        leads: item.count,
        converted: item.converted,
      };
    });

    // 2. Lead Source Analytics (Pie Chart Data)
    const sourceAnalytics = await Lead.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$source',
          value: { $sum: 1 }
        }
      },
      { $sort: { value: -1 } }
    ]);

    const formattedSource = sourceAnalytics.map(item => ({
      name: item._id || 'Unknown',
      value: item.value
    }));

    // 3. Lead Funnel Stage Distribution
    const funnelStages = await Lead.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Format funnel data with all pipeline stages guaranteed
    const stagesList = ['New', 'Assigned', 'Contacted', 'Interested', 'Converted', 'Rejected'];
    const formattedFunnel = stagesList.map(stage => {
      const found = funnelStages.find(item => item._id === stage);
      return {
        stage,
        count: found ? found.count : 0
      };
    });

    // 4. Agent Comparison Analytics (Admin context only)
    let agentComparison = [];
    if (!isAgent) {
      const agents = await User.find({ role: 'agent' });
      for (const agent of agents) {
        const total = await Lead.countDocuments({ assignedTo: agent._id });
        const converted = await Lead.countDocuments({ assignedTo: agent._id, status: 'Converted' });
        const active = await Lead.countDocuments({ 
          assignedTo: agent._id, 
          status: { $in: ['Assigned', 'Contacted', 'Interested'] } 
        });

        agentComparison.push({
          name: agent.name,
          leadsAssigned: total,
          convertedLeads: converted,
          activeWorkload: active,
          conversionRate: total > 0 ? Math.round((converted / total) * 100) : 0,
        });
      }
      // Sort by leads assigned descending
      agentComparison.sort((a, b) => b.leadsAssigned - a.leadsAssigned);
    }

    res.json({
      success: true,
      data: {
        monthlyTrend: formattedMonthlyTrend,
        leadSources: formattedSource,
        funnelDistribution: formattedFunnel,
        agentComparison
      }
    });

  } catch (error) {
    console.error('Analytics Fetch Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error loading charts data. ' + error.message,
    });
  }
};
