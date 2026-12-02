const PRIORITY_WEIGHT = {
  low: 10,
  medium: 20,
  high: 30,
  critical: 40,
};

const TYPE_WEIGHT = {
  exam: 18,
  presentation: 15,
  project: 14,
  submission: 12,
  assignment: 10,
};

/**
 * Format a Date into YYYY-MM-DD in UTC (or local ISO slice when consistent).
 */
function toDateKey(dateInput) {
  const d = new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(dateInput, days) {
  const d = new Date(dateInput);
  d.setDate(d.getDate() + days);
  return d;
}

function getRemainingHours(task) {
  if (task.status === 'completed') return 0;
  const est = Number(task.estimatedHours || 2);
  const done = Number(task.completedHours || 0);
  return Math.max(0.5, Number((est - done).toFixed(1)));
}

/**
 * Compute smart task prioritization score (0 - 100).
 */
function computePriorityScore(task, now = new Date()) {
  if (task.status === 'completed') {
    return {
      priorityScore: 0,
      recommendedPriority: 'low',
      urgencyLabel: 'Completed',
      hoursUntilDue: 0,
    };
  }

  const due = new Date(task.dueDate);
  const hoursUntilDue = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
  const remainingHours = getRemainingHours(task);

  let urgencyPoints = 0;
  if (hoursUntilDue <= 0) urgencyPoints = 45;
  else if (hoursUntilDue <= 24) urgencyPoints = 42;
  else if (hoursUntilDue <= 48) urgencyPoints = 35;
  else if (hoursUntilDue <= 72) urgencyPoints = 28;
  else if (hoursUntilDue <= 168) urgencyPoints = 18;
  else urgencyPoints = 8;

  const pressureRatio = Math.min(1, remainingHours / Math.max(hoursUntilDue, 1));
  const pressurePoints = Math.round(pressureRatio * 20);
  const gradePoints = Math.round(((Number(task.weightPercentage) || 10) / 100) * 15);
  const typePoints = TYPE_WEIGHT[task.type] || 10;
  const manualPoints = Math.round((PRIORITY_WEIGHT[task.priority] || 20) * 0.25);

  const rawScore = urgencyPoints + pressurePoints + gradePoints + typePoints + manualPoints;
  const priorityScore = Math.min(100, Math.max(1, rawScore));

  let recommendedPriority = 'low';
  if (priorityScore >= 80) recommendedPriority = 'critical';
  else if (priorityScore >= 60) recommendedPriority = 'high';
  else if (priorityScore >= 40) recommendedPriority = 'medium';

  let urgencyLabel = 'On Track';
  if (hoursUntilDue <= 0) urgencyLabel = 'Overdue';
  else if (hoursUntilDue <= 24) urgencyLabel = 'Due < 24h';
  else if (hoursUntilDue <= 72) urgencyLabel = 'Due Soon';

  return {
    priorityScore,
    recommendedPriority,
    urgencyLabel,
    hoursUntilDue: Number(hoursUntilDue.toFixed(1)),
  };
}

/**
 * Detect deadline collisions and overloaded days.
 */
function detectConflicts(tasks, options = {}) {
  const dailyMaxHours = Number(options.dailyMaxHours || 5);
  const dailyMaxDeadlines = Number(options.dailyMaxDeadlines || 2);
  const tightWindowHours = Number(options.tightWindowHours || 4);

  const activeTasks = tasks
    .filter((t) => t.status !== 'completed')
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  const byDay = new Map();
  for (const task of activeTasks) {
    const key = toDateKey(task.dueDate);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(task);
  }

  const conflicts = [];

  for (const [dateKey, dayTasks] of byDay.entries()) {
    const totalHours = Number(
      dayTasks.reduce((sum, t) => sum + getRemainingHours(t), 0).toFixed(1)
    );
    const hasExamCollision = dayTasks.filter((t) => t.type === 'exam').length >= 2;
    const isSameDayCollision = dayTasks.length >= 2;
    const isOverloaded = totalHours > dailyMaxHours || dayTasks.length > dailyMaxDeadlines;

    if (isSameDayCollision || isOverloaded) {
      let severity = 'medium';
      if (hasExamCollision || totalHours >= dailyMaxHours * 1.6 || dayTasks.length >= 3) {
        severity = 'critical';
      } else if (isOverloaded || dayTasks.length >= 2) {
        severity = 'high';
      }

      const reasons = [];
      if (isSameDayCollision) {
        reasons.push(`${dayTasks.length} deadlines fall on ${dateKey}`);
      }
      if (totalHours > dailyMaxHours) {
        reasons.push(`${totalHours}h work exceeds your ${dailyMaxHours}h/day limit`);
      }

      conflicts.push({
        id: `day-${dateKey}`,
        type: isOverloaded ? 'OVERLOADED_DAY' : 'SAME_DAY_COLLISION',
        severity,
        dateKey,
        totalHours,
        taskCount: dayTasks.length,
        reason: reasons.join(' • '),
        tasks: dayTasks.map((t) => ({
          _id: String(t._id),
          title: t.title,
          courseCode: t.courseCode,
          type: t.type,
          dueDate: t.dueDate,
          remainingHours: getRemainingHours(t),
        })),
      });
    }
  }

  // Tight-window collisions across consecutive tasks
  for (let i = 0; i < activeTasks.length - 1; i++) {
    const first = activeTasks[i];
    const second = activeTasks[i + 1];
    const diffHours =
      (new Date(second.dueDate).getTime() - new Date(first.dueDate).getTime()) /
      (1000 * 60 * 60);

    if (diffHours >= 0 && diffHours <= tightWindowHours) {
      const sameDayKey = toDateKey(first.dueDate);
      const alreadyLogged = conflicts.some(
        (c) => c.dateKey === sameDayKey && c.taskCount >= 2
      );
      if (!alreadyLogged) {
        conflicts.push({
          id: `window-${first._id}-${second._id}`,
          type: 'TIGHT_WINDOW_COLLISION',
          severity: diffHours <= 1 ? 'critical' : 'high',
          dateKey: sameDayKey,
          totalHours: Number(
            (getRemainingHours(first) + getRemainingHours(second)).toFixed(1)
          ),
          taskCount: 2,
          reason: `"${first.courseCode}" and "${second.courseCode}" are due within ${diffHours.toFixed(1)}h of each other`,
          tasks: [first, second].map((t) => ({
            _id: String(t._id),
            title: t.title,
            courseCode: t.courseCode,
            type: t.type,
            dueDate: t.dueDate,
            remainingHours: getRemainingHours(t),
          })),
        });
      }
    }
  }

  return conflicts.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

/**
 * Analyze 14-day workload, unplanned deadlines (within 3 days), and overall load index.
 */
function analyzeWorkload(tasks, options = {}) {
  const now = options.now ? new Date(options.now) : new Date();
  const dailyMaxHours = Number(options.dailyMaxHours || 5);
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const activeTasks = tasks.filter((t) => t.status !== 'completed');
  const completedTasks = tasks.filter((t) => t.status === 'completed');

  const days = [];
  const dayMap = new Map();

  for (let i = 0; i < 14; i++) {
    const d = addDays(startDay, i);
    const key = toDateKey(d);
    const entry = {
      dateKey: key,
      label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      dueTaskCount: 0,
      dueHours: 0,
      scheduledStudyHours: 0,
      overloaded: false,
      loadPercentage: 0,
    };
    days.push(entry);
    dayMap.set(key, entry);
  }

  for (const task of activeTasks) {
    const dueKey = toDateKey(task.dueDate);
    if (dayMap.has(dueKey)) {
      const entry = dayMap.get(dueKey);
      entry.dueTaskCount += 1;
      entry.dueHours = Number((entry.dueHours + getRemainingHours(task)).toFixed(1));
    }

    for (const block of task.studyBlocks || []) {
      if (!block.completed && dayMap.has(block.dateKey)) {
        const entry = dayMap.get(block.dateKey);
        entry.scheduledStudyHours = Number(
          (entry.scheduledStudyHours + Number(block.hours || 0)).toFixed(1)
        );
      }
    }
  }

  let overloadedDaysCount = 0;
  let peakDay = null;

  for (const entry of days) {
    const effectiveLoad = Math.max(entry.scheduledStudyHours, entry.dueTaskCount > 0 ? entry.dueHours : 0);
    entry.loadPercentage = Math.min(200, Math.round((effectiveLoad / dailyMaxHours) * 100));
    entry.overloaded = entry.dueHours > dailyMaxHours || entry.scheduledStudyHours > dailyMaxHours || entry.dueTaskCount > 2;
    if (entry.overloaded) overloadedDaysCount += 1;
    if (!peakDay || entry.dueHours > peakDay.dueHours) {
      peakDay = entry;
    }
  }

  // Unplanned deadlines within 3 days (no study blocks scheduled yet)
  const threeDaysFromNow = addDays(now, 3);
  const unplannedUrgent = activeTasks.filter((t) => {
    const due = new Date(t.dueDate);
    const hasBlocks = Array.isArray(t.studyBlocks) && t.studyBlocks.some((b) => !b.completed);
    return due >= now && due <= threeDaysFromNow && !hasBlocks;
  });

  const totalRemainingHours = Number(
    activeTasks.reduce((sum, t) => sum + getRemainingHours(t), 0).toFixed(1)
  );

  const totalAllocatedHours = Number(
    activeTasks
      .flatMap((t) => t.studyBlocks || [])
      .filter((b) => !b.completed)
      .reduce((sum, b) => sum + Number(b.hours || 0), 0)
      .toFixed(1)
  );

  return {
    totalActiveTasks: activeTasks.length,
    totalCompletedTasks: completedTasks.length,
    totalRemainingHours,
    totalAllocatedHours,
    overloadedDaysCount,
    peakDay: peakDay && peakDay.dueHours > 0 ? peakDay : null,
    unplannedUrgentTasks: unplannedUrgent.map((t) => ({
      _id: String(t._id),
      title: t.title,
      courseCode: t.courseCode,
      dueDate: t.dueDate,
      remainingHours: getRemainingHours(t),
    })),
    dailyBreakdown: days,
  };
}

/**
 * Automatic study-time allocation & overloaded-day schedule recommender.
 * Spreads task study hours evenly across available days BEFORE each deadline,
 * prioritizing earlier deadlines and avoiding overloaded days.
 */
function generateScheduleRecommendations(tasks, options = {}) {
  const now = options.now ? new Date(options.now) : new Date();
  const dailyMaxHours = Number(options.dailyMaxHours || 5);
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const activeTasks = tasks
    .filter((t) => t.status !== 'completed')
    .map((t) => ({
      task: t,
      remainingHours: getRemainingHours(t),
      ...computePriorityScore(t, now),
    }))
    .sort((a, b) => {
      const dueDiff = new Date(a.task.dueDate) - new Date(b.task.dueDate);
      if (dueDiff !== 0) return dueDiff;
      return b.priorityScore - a.priorityScore;
    });

  // Track allocated hours per dayKey
  const dayLoad = new Map();
  const dayStartSlotHour = new Map();

  function getDayLoad(key) {
    return dayLoad.get(key) || 0;
  }

  function addStudyBlockForDay(dayDate, hours) {
    const key = toDateKey(dayDate);
    const currentStart = dayStartSlotHour.get(key) ?? 9; // start at 9:00 AM
    const startTime = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), currentStart, 0, 0);
    const durationMs = hours * 60 * 60 * 1000;
    const endTime = new Date(startTime.getTime() + durationMs);

    dayLoad.set(key, Number((getDayLoad(key) + hours).toFixed(1)));
    dayStartSlotHour.set(key, Math.min(21, currentStart + Math.ceil(hours)));

    return {
      dateKey: key,
      startTime,
      endTime,
      hours,
      completed: false,
    };
  }

  const recommendations = [];
  const taskSchedules = [];
  const conflicts = detectConflicts(tasks, { dailyMaxHours, dailyMaxDeadlines: options.dailyMaxDeadlines || 2 });

  for (const item of activeTasks) {
    const { task, remainingHours } = item;
    const due = new Date(task.dueDate);
    const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());

    // Candidate days: from today up to dueDay (or 1 day before dueDay if time allows)
    const candidateDays = [];
    let cursor = new Date(startDay);
    while (cursor <= dueDay && candidateDays.length < 21) {
      candidateDays.push(new Date(cursor));
      cursor = addDays(cursor, 1);
    }
    if (candidateDays.length === 0) {
      candidateDays.push(new Date(startDay));
    }

    let hoursToAllocate = remainingHours;
    const blocks = [];

    // Pass 1: Fill days strictly below dailyMaxHours, preferring lighter days (especially avoiding due day overload)
    const sortedCandidates = [...candidateDays].sort((a, b) => {
      const loadA = getDayLoad(toDateKey(a));
      const loadB = getDayLoad(toDateKey(b));
      if (loadA !== loadB) return loadA - loadB;
      return a - b;
    });

    for (const dayDate of sortedCandidates) {
      if (hoursToAllocate <= 0) break;
      const key = toDateKey(dayDate);
      const available = Number((dailyMaxHours - getDayLoad(key)).toFixed(1));
      if (available >= 0.5) {
        const chunk = Math.min(hoursToAllocate, available, 2); // max 2h focused block per pass
        const roundedChunk = Math.max(0.5, Math.round(chunk * 2) / 2);
        blocks.push(addStudyBlockForDay(dayDate, roundedChunk));
        hoursToAllocate = Number((hoursToAllocate - roundedChunk).toFixed(1));
      }
    }

    // Pass 2: If still remaining, allow balanced spillover evenly across candidate days
    let safety = 0;
    while (hoursToAllocate > 0 && safety < 20) {
      safety++;
      const lightest = [...candidateDays].sort(
        (a, b) => getDayLoad(toDateKey(a)) - getDayLoad(toDateKey(b))
      )[0];
      const chunk = Math.min(hoursToAllocate, 1.5);
      const roundedChunk = Math.max(0.5, Math.round(chunk * 2) / 2);
      blocks.push(addStudyBlockForDay(lightest, roundedChunk));
      hoursToAllocate = Number((hoursToAllocate - roundedChunk).toFixed(1));
    }

    blocks.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

    const dueKey = toDateKey(dueDay);
    const movedEarlyHours = Number(
      blocks
        .filter((b) => b.dateKey < dueKey)
        .reduce((sum, b) => sum + b.hours, 0)
        .toFixed(1)
    );

    if (movedEarlyHours > 0) {
      const firstDay = blocks[0].dateKey;
      recommendations.push({
        taskId: String(task._id),
        courseCode: task.courseCode,
        title: task.title,
        dueDateKey: dueKey,
        recommendedStartDateKey: firstDay,
        movedHours: movedEarlyHours,
        message: `Start "${task.courseCode}: ${task.title}" early on ${firstDay} (${movedEarlyHours}h spread before ${dueKey}) to prevent due-day overload.`,
      });
    }

    taskSchedules.push({
      taskId: String(task._id),
      title: task.title,
      courseCode: task.courseCode,
      dueDate: task.dueDate,
      priorityScore: item.priorityScore,
      recommendedPriority: item.recommendedPriority,
      studyBlocks: blocks,
    });
  }

  return {
    dailyMaxHours,
    conflictsDetected: conflicts.length,
    recommendations,
    taskSchedules,
    projectedDailyLoad: Array.from(dayLoad.entries())
      .map(([dateKey, hours]) => ({ dateKey, hours }))
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
  };
}

module.exports = {
  toDateKey,
  getRemainingHours,
  computePriorityScore,
  detectConflicts,
  analyzeWorkload,
  generateScheduleRecommendations,
};
