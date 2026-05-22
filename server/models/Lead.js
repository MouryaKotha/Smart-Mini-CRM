const mongoose = require('mongoose');

const NoteSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const HistorySchema = new mongoose.Schema({
  action: {
    type: String,
    required: true, // e.g. 'CREATED', 'ASSIGNED', 'STATUS_CHANGE', 'NOTE_ADDED'
  },
  description: {
    type: String,
    required: true,
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false, // Can be null for system actions (like automatic routing)
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const LeadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add customer name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please add customer email'],
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: [true, 'Please add customer phone number'],
      trim: true,
    },
    source: {
      type: String,
      required: [true, 'Please add lead source'],
      trim: true,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['New', 'Assigned', 'Contacted', 'Interested', 'Converted', 'Rejected'],
      default: 'New',
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    notes: [NoteSchema],
    history: [HistorySchema],
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to add initial 'CREATED' log if lead is new
LeadSchema.pre('save', function (next) {
  if (this.isNew && this.history.length === 0) {
    this.history.push({
      action: 'CREATED',
      description: 'Lead uploaded and created in the system',
      performedBy: null,
    });
  }
  next();
});

const Lead = mongoose.model('Lead', LeadSchema);
const { wrapModel } = require('../config/mockMongoose');
const wrappedModel = wrapModel(Lead);

module.exports = new Proxy(Lead, {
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
