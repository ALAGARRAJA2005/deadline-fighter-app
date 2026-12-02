const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    dailyMaxHours: {
      type: Number,
      default: 5,
      min: 1,
      max: 16,
    },
    dailyMaxDeadlines: {
      type: Number,
      default: 2,
      min: 1,
      max: 10,
    },
    reminderLeadMinutes: {
      type: Number,
      default: 180,
      min: 15,
      max: 10080,
    },
    studyHoursLogged: {
      type: Number,
      default: 0,
      min: 0,
    },
    tasksCompletedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
