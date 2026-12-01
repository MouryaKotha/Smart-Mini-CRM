const User = require('../models/User');
const jwt = require('jsonwebtoken');
const ActivityLog = require('../models/ActivityLog');

const requireSecret = (name) => {
  if (!process.env[name]) throw new Error(`${name} must be set in the environment`);
  return process.env[name];
};

// Generate JWT token helper
const generateToken = (id) => {
  return jwt.sign({ id }, requireSecret('JWT_SECRET'), {
    expiresIn: '30d',
  });
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public (or Admin only depending on CRM. The prompt says user registration under auth APIs)
 */
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, tier } = req.body;

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists',
      });
    }

    // Public registration always creates a sales agent. Administrators are never created
    // from request input (use a seed script or an existing admin instead).
    const user = await User.create({
      name,
      email,
      password,
      role: 'agent',
      tier: tier || 'Junior',
    });

    if (user) {
      // Log agent creation if role is agent, or user register
      await ActivityLog.create({
        user: user._id,
        userName: user.name,
        actionType: 'AGENT_CREATED',
        details: `New ${user.role} user created: ${user.name} (${user.email})`,
      });

      res.status(201).json({
        success: true,
        token: generateToken(user._id),
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          tier: user.tier,
          isActive: user.isActive,
        },
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid user data provided',
      });
    }
  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration. ' + error.message,
    });
  }
};

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password',
      });
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact an administrator.',
      });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Log the successful login activity
    await ActivityLog.create({
      user: user._id,
      userName: user.name,
      actionType: 'USER_LOGIN',
      details: `${user.name} logged in successfully`,
    });

    res.json({
      success: true,
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tier: user.tier,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login. ' + error.message,
    });
  }
};

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/profile
 * @access  Private
 */
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user) {
      res.json({
        success: true,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          tier: user.tier,
          isActive: user.isActive,
          conversionStats: user.conversionStats,
        },
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'User profile not found',
      });
    }
  } catch (error) {
    console.error('Get Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching profile. ' + error.message,
    });
  }
};
/**
 * @desc    Update current user profile (name / password)
 * @route   PUT /api/auth/profile
 * @access  Private
 */
exports.updateProfile = async (req, res) => {
  try {
    const { name, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Update display name
    if (name && name.trim()) {
      user.name = name.trim();
    }

    // Update password (requires current password verification)
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: 'Please provide your current password to set a new one.' });
      }
      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
      }
      user.password = newPassword; // will be hashed by pre-save hook
    }

    await user.save();

    await ActivityLog.create({
      user: user._id,
      userName: user.name,
      actionType: 'USER_LOGIN', // reuse closest type
      details: `Profile updated by ${user.name}`,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tier: user.tier,
        isActive: user.isActive,
        conversionStats: user.conversionStats,
      },
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ success: false, message: 'Server error updating profile. ' + error.message });
  }
};
