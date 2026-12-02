const test = require('node:test');
const assert = require('node:assert/strict');
const {
  computePriorityScore,
  detectConflicts,
  analyzeWorkload,
  generateScheduleRecommendations,
} = require('../src/services/conflictEngine');

const baseNow = new Date('2026-12-01T08:00:00.000Z');

const sampleTasks = [
  {
    _id: 't1',
    title: 'Research Paper First Draft',
    courseCode: 'IAT 309W',
    type: 'assignment',
    dueDate: new Date('2026-12-03T08:30:00.000Z'),
    estimatedHours: 4,
    completedHours: 0,
    priority: 'high',
    weightPercentage: 25,
    status: 'pending',
    studyBlocks: [],
  },
  {
    _id: 't2',
    title: 'Project Description & Annotations',
    courseCode: 'IAT 309W',
    type: 'submission',
    dueDate: new Date('2026-12-03T10:30:00.000Z'),
    estimatedHours: 3,
    completedHours: 0,
    priority: 'critical',
    weightPercentage: 15,
    status: 'pending',
    studyBlocks: [],
  },
  {
    _id: 't3',
    title: 'Midterm Exam',
    courseCode: 'IAT 312',
    type: 'exam',
    dueDate: new Date('2026-12-05T14:00:00.000Z'),
    estimatedHours: 5,
    completedHours: 1,
    priority: 'critical',
    weightPercentage: 35,
    status: 'in_progress',
    studyBlocks: [],
  },
];

test('detectConflicts flags same-day collision and overloaded day', () => {
  const conflicts = detectConflicts(sampleTasks, {
    dailyMaxHours: 5,
    dailyMaxDeadlines: 2,
  });

  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].type, 'OVERLOADED_DAY');
  assert.equal(conflicts[0].taskCount, 2);
  assert.equal(conflicts[0].totalHours, 7);
  assert.equal(conflicts[0].severity, 'high');
});

test('computePriorityScore ranks urgent high-weight exam higher than completed task', () => {
  const activeScore = computePriorityScore(sampleTasks[2], baseNow);
  const completedScore = computePriorityScore(
    { ...sampleTasks[0], status: 'completed' },
    baseNow
  );

  assert.ok(activeScore.priorityScore > 50);
  assert.equal(completedScore.priorityScore, 0);
  assert.equal(completedScore.urgencyLabel, 'Completed');
});

test('analyzeWorkload flags unplanned urgent deadlines within 3 days', () => {
  const analysis = analyzeWorkload(sampleTasks, {
    now: baseNow,
    dailyMaxHours: 5,
  });

  assert.equal(analysis.totalActiveTasks, 3);
  assert.equal(analysis.unplannedUrgentTasks.length, 2);
  assert.equal(analysis.overloadedDaysCount, 1);
});

test('generateScheduleRecommendations distributes study hours before overloaded due day', () => {
  const plan = generateScheduleRecommendations(sampleTasks, {
    now: baseNow,
    dailyMaxHours: 5,
    dailyMaxDeadlines: 2,
  });

  assert.equal(plan.taskSchedules.length, 3);
  assert.ok(plan.recommendations.length >= 1);

  const totalAllocated = plan.taskSchedules
    .flatMap((s) => s.studyBlocks)
    .reduce((sum, b) => sum + b.hours, 0);

  // 4 + 3 + (5 - 1) = 11 remaining hours
  assert.equal(totalAllocated, 11);
});
