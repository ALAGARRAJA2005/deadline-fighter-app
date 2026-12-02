const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Task = require('../models/Task');
const { authMiddleware, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

function signToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '30d' });
}

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    dailyMaxHours: user.dailyMaxHours,
    dailyMaxDeadlines: user.dailyMaxDeadlines,
    reminderLeadMinutes: user.reminderLeadMinutes,
    studyHoursLogged: user.studyHoursLogged,
    tasksCompletedCount: user.tasksCompletedCount,
  };
}

function buildStarterTasks(userId) {
  const now = new Date();
  const day = (offsetDays, hour, minute = 0) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays, hour, minute, 0);
    return d;
  };

  return [
    {
      userId,
      title: 'Research Paper First Draft',
      courseCode: 'IAT 309W',
      type: 'assignment',
      dueDate: day(2, 8, 30),
      estimatedHours: 4,
      completedHours: 1,
      priority: 'high',
      weightPercentage: 25,
      status: 'in_progress',
      color: '#7C3AED',
      notes: 'Include literature review and APA citations.',
    },
    {
      userId,
      title: 'Project Description & Annotations',
      courseCode: 'IAT 309W',
      type: 'submission',
      dueDate: day(2, 11, 30),
      estimatedHours: 2.5,
      completedHours: 0,
      priority: 'critical',
      weightPercentage: 15,
      status: 'pending',
      color: '#DB2777',
      notes: 'Same-day deadline conflict with Research Paper First Draft!',
    },
    {
      userId,
      title: 'Midterm Exam Review',
      courseCode: 'IAT 312',
      type: 'exam',
      dueDate: day(3, 14, 30),
      estimatedHours: 5,
      completedHours: 0,
      priority: 'critical',
      weightPercentage: 30,
      status: 'pending',
      color: '#EA580C',
      notes: 'Covers chapters 1-6 and interactive design heuristics.',
    },
    {
      userId,
      title: 'Script & Logline Team Presentation',
      courseCode: 'IAT 343',
      type: 'presentation',
      dueDate: day(3, 16, 0),
      estimatedHours: 2,
      completedHours: 0,
      priority: 'high',
      weightPercentage: 20,
      status: 'pending',
      color: '#0D9488',
      notes: 'Coordinate slides with team before class.',
    },
    {
      userId,
      title: 'Database Schema Lab',
      courseCode: 'CMPT 354',
      type: 'assignment',
      dueDate: day(5, 23, 59),
      estimatedHours: 3,
      completedHours: 1.5,
      priority: 'medium',
      weightPercentage: 10,
      status: 'in_progress',
      color: '#2563EB',
      notes: 'Normalize ER diagram to BCNF.',
    },
  ];
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, seedDemoTasks } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      passwordHash,
      studyHoursLogged: seedDemoTasks ? 12.5 : 0,
      tasksCompletedCount: seedDemoTasks ? 5 : 0,
    });

    if (seedDemoTasks) {
      await Task.insertMany(buildStarterTasks(user._id));
    }

    const token = signToken(user._id);
    return res.status(201).json({ token, user: formatUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Registration failed', details: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken(user._id);
    return res.json({ token, user: formatUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed', details: err.message });
  }
});

// One-tap demo login for immediate evaluation
router.post('/demo', async (req, res) => {
  try {
    const demoEmail = 'demo@deadlinefighter.app';
    let user = await User.findOne({ email: demoEmail });
    if (!user) {
      const passwordHash = await bcrypt.hash('DemoPass123!', 10);
      user = await User.create({
        name: 'Deadline Fighter',
        email: demoEmail,
        passwordHash,
        dailyMaxHours: 5,
        dailyMaxDeadlines: 2,
        studyHoursLogged: 12.5,
        tasksCompletedCount: 5,
      });
      await Task.insertMany(buildStarterTasks(user._id));
    } else {
      const count = await Task.countDocuments({ userId: user._id });
      if (count === 0) {
        await Task.insertMany(buildStarterTasks(user._id));
      }
    }

    const token = signToken(user._id);
    return res.json({ token, user: formatUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Demo login failed', details: err.message });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  return res.json({ user: formatUser(req.user) });
});

router.patch('/preferences', authMiddleware, async (req, res) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = String(req.body.name).trim();
    if (req.body.dailyMaxHours !== undefined) {
      updates.dailyMaxHours = Math.min(16, Math.max(1, Number(req.body.dailyMaxHours)));
    }
    if (req.body.dailyMaxDeadlines !== undefined) {
      updates.dailyMaxDeadlines = Math.min(10, Math.max(1, Number(req.body.dailyMaxDeadlines)));
    }
    if (req.body.reminderLeadMinutes !== undefined) {
      updates.reminderLeadMinutes = Math.min(10080, Math.max(15, Number(req.body.reminderLeadMinutes)));
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    return res.json({ user: formatUser(updated) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update preferences', details: err.message });
  }
});

module.exports = router;
