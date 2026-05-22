const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // Null for system operations
    },
    userName: {
      type: String,
      default: 'System',
    },
    actionType: {
      type: String,
      required: true,
      enum: [
        'USER_LOGIN',
        'LEAD_CREATED',
        'LEAD_ASSIGNED',
        'LEAD_STATUS_UPDATE',
        'AGENT_CREATED',
        'LEAD_DELETED',
        'CSV_IMPORT',
        'SETTINGS_UPDATE',
      ],
    },
    details: {
      type: String,
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

// Create index for quick timeline filtering
ActivityLogSchema.index({ createdAt: -1 });

const ActivityLog = mongoose.model('ActivityLog', ActivityLogSchema);
const { wrapModel } = require('../config/mockMongoose');
const wrappedModel = wrapModel(ActivityLog);

module.exports = new Proxy(ActivityLog, {
  get(target, prop, receiver) {
    if (mongoose.connection.readyState !== 1) {
      return Reflect.get(wrappedModel, prop, receiver);
    }
    return Reflect.get(target, prop, receiver);
  },
  construct(target, argumentsList, newTarget) {
    if (mongoose.connection.readyState !== 1) {
      return Reflect.construct(wrappedModel, argumentsList, newTarget);
    }
    return Reflect.construct(target, argumentsList, newTarget);
  }
});
