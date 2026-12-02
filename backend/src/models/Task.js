const mongoose = require('mongoose');

const studyBlockSchema = new mongoose.Schema(
  {
    dateKey: { type: String, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    hours: { type: Number, required: true, min: 0.5 },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    courseCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 24,
    },
    type: {
      type: String,
      enum: ['assignment', 'exam', 'presentation', 'submission', 'project'],
      default: 'assignment',
    },
    dueDate: {
      type: Date,
      required: true,
      index: true,
    },
    estimatedHours: {
      type: Number,
      required: true,
      min: 0.5,
      max: 100,
      default: 3,
    },
    completedHours: {
      type: Number,
      default: 0,
      min: 0,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    weightPercentage: {
      type: Number,
      default: 15,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
    },
    color: {
      type: String,
      default: '#7C3AED',
    },
    notes: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    studyBlocks: {
      type: [studyBlockSchema],
      default: [],
    },
    reminderEnabled: {
      type: Boolean,
      default: true,
    },
    reminderOffsetsMinutes: {
      type: [Number],
      default: [1440, 180],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);
