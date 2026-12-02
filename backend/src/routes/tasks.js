const express = require('express');
const Task = require('../models/Task');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');
const { computePriorityScore } = require('../services/conflictEngine');

const router = express.Router();

router.use(authMiddleware);

function enrichTask(taskDoc) {
  const obj = taskDoc.toObject ? taskDoc.toObject() : taskDoc;
  return {
    ...obj,
    ...computePriorityScore(obj),
  };
}

// List all tasks sorted by smart priority or due date
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.user._id }).sort({ dueDate: 1 });
    const enriched = tasks.map(enrichTask);
    if (req.query.sort === 'priority') {
      enriched.sort((a, b) => b.priorityScore - a.priorityScore);
    }
    return res.json({ tasks: enriched });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch tasks', details: err.message });
  }
});

// Create a task
router.post('/', async (req, res) => {
  try {
    const {
      title,
      courseCode,
      type,
      dueDate,
      estimatedHours,
      completedHours,
      priority,
      weightPercentage,
      color,
      notes,
      reminderEnabled,
      reminderOffsetsMinutes,
    } = req.body;

    if (!title || !courseCode || !dueDate) {
      return res.status(400).json({ error: 'title, courseCode, and dueDate are required' });
    }

    const task = await Task.create({
      userId: req.user._id,
      title: String(title).trim(),
      courseCode: String(courseCode).trim().toUpperCase(),
      type: type || 'assignment',
      dueDate: new Date(dueDate),
      estimatedHours: Number(estimatedHours) || 2,
      completedHours: Number(completedHours) || 0,
      priority: priority || 'medium',
      weightPercentage: weightPercentage !== undefined ? Number(weightPercentage) : 15,
      color: color || '#7C3AED',
      notes: notes || '',
      reminderEnabled: reminderEnabled !== undefined ? Boolean(reminderEnabled) : true,
      reminderOffsetsMinutes: Array.isArray(reminderOffsetsMinutes)
        ? reminderOffsetsMinutes
        : [1440, req.user.reminderLeadMinutes || 180],
    });

    return res.status(201).json({ task: enrichTask(task) });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to create task', details: err.message });
  }
});

// Update a task (including status toggle or study block completion)
router.patch('/:id', async (req, res) => {
  try {
    const existing = await Task.findOne({ _id: req.params.id, userId: req.user._id });
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const wasCompleted = existing.status === 'completed';
    const allowedFields = [
      'title',
      'courseCode',
      'type',
      'dueDate',
      'estimatedHours',
      'completedHours',
      'priority',
      'weightPercentage',
      'status',
      'color',
      'notes',
      'studyBlocks',
      'reminderEnabled',
      'reminderOffsetsMinutes',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        existing[field] = req.body[field];
      }
    }

    if (existing.status === 'completed' && !wasCompleted) {
      const addedHours = Math.max(0, existing.estimatedHours - existing.completedHours);
      existing.completedHours = existing.estimatedHours;
      await User.findByIdAndUpdate(req.user._id, {
        $inc: {
          tasksCompletedCount: 1,
          studyHoursLogged: Number(addedHours.toFixed(1)),
        },
      });
    } else if (existing.status !== 'completed' && wasCompleted) {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { tasksCompletedCount: -1 },
      });
    }

    await existing.save();
    return res.json({ task: enrichTask(existing) });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update task', details: err.message });
  }
});

// Toggle a specific allocated study block as completed and log study hours
router.patch('/:id/study-blocks/:blockId', async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const block = task.studyBlocks.id(req.params.blockId);
    if (!block) {
      return res.status(404).json({ error: 'Study block not found' });
    }

    const nextCompleted = req.body.completed !== undefined ? Boolean(req.body.completed) : !block.completed;
    if (nextCompleted !== block.completed) {
      const delta = nextCompleted ? block.hours : -block.hours;
      block.completed = nextCompleted;
      task.completedHours = Math.max(0, Number((task.completedHours + delta).toFixed(1)));
      if (task.completedHours > 0 && task.status === 'pending') {
        task.status = 'in_progress';
      }
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { studyHoursLogged: delta },
      });
      await task.save();
    }

    return res.json({ task: enrichTask(task) });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update study block', details: err.message });
  }
});

// Delete a task
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ error: 'Task not found' });
    }
    return res.json({ deletedId: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete task', details: err.message });
  }
});

module.exports = router;
