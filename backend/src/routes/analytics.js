const express = require('express');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');
const {
  computePriorityScore,
  detectConflicts,
  analyzeWorkload,
  generateScheduleRecommendations,
} = require('../services/conflictEngine');

const router = express.Router();

router.use(authMiddleware);

// Full dashboard overview: conflicts, workload, prioritized tasks, recommendations
router.get('/overview', async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.user._id }).sort({ dueDate: 1 });
    const options = {
      dailyMaxHours: req.user.dailyMaxHours,
      dailyMaxDeadlines: req.user.dailyMaxDeadlines,
    };

    const conflicts = detectConflicts(tasks, options);
    const workload = analyzeWorkload(tasks, options);
    const schedulePlan = generateScheduleRecommendations(tasks, options);

    const prioritizedTasks = tasks
      .filter((t) => t.status !== 'completed')
      .map((t) => {
        const obj = t.toObject();
        return { ...obj, ...computePriorityScore(obj) };
      })
      .sort((a, b) => b.priorityScore - a.priorityScore);

    return res.json({
      conflicts,
      workload,
      prioritizedTasks,
      schedulePlan,
      achievements: {
        studyHoursLogged: req.user.studyHoursLogged,
        tasksCompletedCount: req.user.tasksCompletedCount,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate overview', details: err.message });
  }
});

// Apply automatic study-time allocation / recommended schedule to MongoDB
router.post('/apply-schedule', async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.user._id, status: { $ne: 'completed' } });
    const schedulePlan = generateScheduleRecommendations(tasks, {
      dailyMaxHours: req.user.dailyMaxHours,
      dailyMaxDeadlines: req.user.dailyMaxDeadlines,
    });

    const bulkOps = schedulePlan.taskSchedules.map((item) => ({
      updateOne: {
        filter: { _id: item.taskId, userId: req.user._id },
        update: {
          $set: {
            studyBlocks: item.studyBlocks,
          },
        },
      },
    }));

    if (bulkOps.length > 0) {
      await Task.bulkWrite(bulkOps);
    }

    const updatedTasks = await Task.find({ userId: req.user._id }).sort({ dueDate: 1 });
    return res.json({
      appliedCount: bulkOps.length,
      schedulePlan,
      tasks: updatedTasks.map((t) => {
        const obj = t.toObject();
        return { ...obj, ...computePriorityScore(obj) };
      }),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to apply recommended schedule', details: err.message });
  }
});

module.exports = router;
