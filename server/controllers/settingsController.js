const SystemSetting = require('../models/SystemSetting');
const ActivityLog = require('../models/ActivityLog');
const { getIO } = require('../config/socket');

/**
 * @desc    Get system settings / lead distribution configuration
 * @route   GET /api/settings
 * @access  Private
 */
exports.getSettings = async (req, res) => {
  try {
    let setting = await SystemSetting.findOne({ key: 'assignment_config' });
    if (!setting) {
      setting = new SystemSetting();
      await setting.save();
    }

    res.json({
      success: true,
      settings: setting,
    });
  } catch (error) {
    console.error('Get Settings Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error loading settings. ' + error.message,
    });
  }
};

/**
 * @desc    Update lead distribution system configuration
 * @route   PUT /api/settings
 * @access  Private (Admin only)
 */
exports.updateSettings = async (req, res) => {
  try {
    const { currentAlgorithm, isAutoDistributionEnabled } = req.body;

    let setting = await SystemSetting.findOne({ key: 'assignment_config' });
    if (!setting) {
      setting = new SystemSetting();
    }

    const prevAlgo = setting.currentAlgorithm;
    const prevEnabled = setting.isAutoDistributionEnabled;

    if (currentAlgorithm) setting.currentAlgorithm = currentAlgorithm;
    if (isAutoDistributionEnabled !== undefined) setting.isAutoDistributionEnabled = isAutoDistributionEnabled;

    await setting.save();

    // Check if configuration actually changed to log activity
    if (prevAlgo !== setting.currentAlgorithm || prevEnabled !== setting.isAutoDistributionEnabled) {
      const details = `Lead Distribution Config updated by Admin "${req.user.name}": ` +
        `Algorithm changed [${prevAlgo} -> ${setting.currentAlgorithm}], ` +
        `Auto-Distribution [${prevEnabled ? 'ON' : 'OFF'} -> ${setting.isAutoDistributionEnabled ? 'ON' : 'OFF'}].`;

      await ActivityLog.create({
        user: req.user._id,
        userName: req.user.name,
        actionType: 'SETTINGS_UPDATE',
        details,
        metadata: {
          previousAlgorithm: prevAlgo,
          newAlgorithm: setting.currentAlgorithm,
          previousEnabled: prevEnabled,
          newEnabled: setting.isAutoDistributionEnabled
        }
      });

      // Broadcast changes to all admins in real-time
      getIO().to('admins').emit('settings_updated', {
        settings: setting,
        message: 'System assignment configuration has been updated.',
      });
    }

    res.json({
      success: true,
      message: 'Lead distribution configuration updated successfully',
      settings: setting,
    });

  } catch (error) {
    console.error('Update Settings Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating settings. ' + error.message,
    });
  }
};
