const ActivityLog = require('../models/ActivityLog');

/**
 * @desc    Get system activity logs (Admin only)
 * @route   GET /api/logs
 * @access  Private (Admin only)
 */
exports.getActivityLogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 30;
    const skip = (page - 1) * limit;

    const totalLogs = await ActivityLog.countDocuments();
    const logs = await ActivityLog.find()
      .populate('user', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      success: true,
      count: logs.length,
      pagination: {
        totalLogs,
        totalPages: Math.ceil(totalLogs / limit),
        currentPage: page,
        limit,
      },
      logs,
    });
  } catch (error) {
    console.error('Fetch Logs Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error loading activity audit trail. ' + error.message,
    });
  }
};
