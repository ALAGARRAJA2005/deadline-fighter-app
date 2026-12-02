export type TaskType = 'assignment' | 'exam' | 'presentation' | 'submission' | 'project';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export interface StudyBlock {
  _id?: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  hours: number;
  completed: boolean;
}

export interface TaskItem {
  _id: string;
  title: string;
  courseCode: string;
  type: TaskType;
  dueDate: string;
  estimatedHours: number;
  completedHours: number;
  priority: TaskPriority;
  weightPercentage: number;
  status: TaskStatus;
  color: string;
  notes: string;
  studyBlocks: StudyBlock[];
  reminderEnabled: boolean;
  reminderOffsetsMinutes: number[];
  priorityScore?: number;
  recommendedPriority?: TaskPriority;
  urgencyLabel?: string;
  hoursUntilDue?: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  dailyMaxHours: number;
  dailyMaxDeadlines: number;
  reminderLeadMinutes: number;
  studyHoursLogged: number;
  tasksCompletedCount: number;
}

export interface ConflictTaskRef {
  _id: string;
  title: string;
  courseCode: string;
  type: TaskType;
  dueDate: string;
  remainingHours: number;
}

export interface ConflictItem {
  id: string;
  type: 'OVERLOADED_DAY' | 'SAME_DAY_COLLISION' | 'TIGHT_WINDOW_COLLISION';
  severity: 'medium' | 'high' | 'critical';
  dateKey: string;
  totalHours: number;
  taskCount: number;
  reason: string;
  tasks: ConflictTaskRef[];
}

export interface DailyWorkload {
  dateKey: string;
  label: string;
  dueTaskCount: number;
  dueHours: number;
  scheduledStudyHours: number;
  overloaded: boolean;
  loadPercentage: number;
}

export interface WorkloadAnalysis {
  totalActiveTasks: number;
  totalCompletedTasks: number;
  totalRemainingHours: number;
  totalAllocatedHours: number;
  overloadedDaysCount: number;
  peakDay: DailyWorkload | null;
  unplannedUrgentTasks: Array<{
    _id: string;
    title: string;
    courseCode: string;
    dueDate: string;
    remainingHours: number;
  }>;
  dailyBreakdown: DailyWorkload[];
}

export interface ScheduleRecommendation {
  taskId: string;
  courseCode: string;
  title: string;
  dueDateKey: string;
  recommendedStartDateKey: string;
  movedHours: number;
  message: string;
}

export interface SchedulePlan {
  dailyMaxHours: number;
  conflictsDetected: number;
  recommendations: ScheduleRecommendation[];
  taskSchedules: Array<{
    taskId: string;
    title: string;
    courseCode: string;
    dueDate: string;
    priorityScore: number;
    recommendedPriority: TaskPriority;
    studyBlocks: StudyBlock[];
  }>;
  projectedDailyLoad: Array<{ dateKey: string; hours: number }>;
}

export interface OverviewResponse {
  conflicts: ConflictItem[];
  workload: WorkloadAnalysis;
  prioritizedTasks: TaskItem[];
  schedulePlan: SchedulePlan;
  achievements: {
    studyHoursLogged: number;
    tasksCompletedCount: number;
  };
}
