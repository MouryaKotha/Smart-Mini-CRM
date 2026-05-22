const mongoose = require('mongoose');

const SystemSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'assignment_config',
      unique: true,
    },
    currentAlgorithm: {
      type: String,
      enum: ['ROUND_ROBIN', 'WORKLOAD_BALANCING', 'PRIORITY_BASED'],
      default: 'ROUND_ROBIN',
    },
    isAutoDistributionEnabled: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const SystemSetting = mongoose.model('SystemSetting', SystemSettingSchema);
const { wrapModel } = require('../config/mockMongoose');
const wrappedModel = wrapModel(SystemSetting);

module.exports = new Proxy(SystemSetting, {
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
