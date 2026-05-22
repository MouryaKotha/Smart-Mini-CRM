const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email',
      ],
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Please add a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't return password by default
    },
    role: {
      type: String,
      enum: ['admin', 'agent'],
      default: 'agent',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    tier: {
      type: String,
      enum: ['Senior', 'Junior'],
      default: 'Junior',
    },
    lastAssignedAt: {
      type: Date,
      default: null,
    },
    conversionStats: {
      convertedCount: {
        type: Number,
        default: 0,
      },
      totalAssignedCount: {
        type: Number,
        default: 0,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Encrypt password using bcrypt
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match user entered password to hashed password in database
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', UserSchema);
const { wrapModel } = require('../config/mockMongoose');
const wrappedModel = wrapModel(User);

module.exports = new Proxy(User, {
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
