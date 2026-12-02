import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { OverviewResponse, TaskItem, UserProfile } from '../types';
import { COLORS, formatShortDate, formatTime } from '../theme';

interface Props {
  user: UserProfile;
  overview: OverviewResponse | null;
  tasks: TaskItem[];
  refreshing: boolean;
  onRefresh: () => void;
  onOpenConflicts: () => void;
  onEditTask: (task: TaskItem) => void;
  onToggleComplete: (task: TaskItem) => void;
  onAutoSchedule: () => void;
}

export const DashboardScreen: React.FC<Props> = ({
  user,
  overview,
  tasks,
  refreshing,
  onRefresh,
  onOpenConflicts,
  onEditTask,
  onToggleComplete,
  onAutoSchedule,
}) => {
  const conflicts = overview?.conflicts || [];
  const workload = overview?.workload;
  const prioritized = overview?.prioritizedTasks || [];
  const unplanned = workload?.unplannedUrgentTasks || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 95 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      {/* DDLFighter-style Hero Assistant Card */}
      <View style={styles.assistantCard}>
        <View style={styles.assistantTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Hi, {user.name}!</Text>
            <Text style={styles.subGreeting}>
              {workload?.totalActiveTasks || 0} active deadlines • {workload?.totalRemainingHours || 0}h workload left
            </Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {conflicts.length} {conflicts.length === 1 ? 'Conflict' : 'Conflicts'}
            </Text>
          </View>
        </View>

        {/* Deadline Warning Banner */}
        {(unplanned.length > 0 || conflicts.length > 0) && (
          <View style={styles.warningBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Ionicons name="warning" size={16} color="#FDE047" />
              <Text style={styles.warningTitle}>Deadline Warning</Text>
            </View>
            <Text style={styles.warningBody}>
              {conflicts.length > 0
                ? conflicts[0].reason
                : `${unplanned[0].courseCode} (${unplanned[0].title}) is due within 3 days with no study blocks scheduled.`}
            </Text>
            <View style={styles.warningActions}>
              <TouchableOpacity style={styles.whiteBtn} onPress={onAutoSchedule}>
                <Text style={styles.whiteBtnText}>Auto-Plan Study</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.ghostBtn} onPress={onOpenConflicts}>
                <Text style={styles.ghostBtnText}>View Conflicts</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Achievement Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{overview?.achievements.studyHoursLogged ?? user.studyHoursLogged}h</Text>
            <Text style={styles.statLabel}>Study Hours Logged</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{overview?.achievements.tasksCompletedCount ?? user.tasksCompletedCount}</Text>
            <Text style={styles.statLabel}>Tasks Completed</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{workload?.overloadedDaysCount ?? 0}</Text>
            <Text style={styles.statLabel}>Overloaded Days</Text>
          </View>
        </View>
      </View>

      {/* Smart Prioritized Deadlines */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Smart Task Prioritization</Text>
        <Text style={styles.sectionHint}>Sorted by urgency & weight</Text>
      </View>

      {prioritized.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="checkmark-circle" size={38} color={COLORS.success} />
          <Text style={styles.emptyTitle}>All caught up!</Text>
          <Text style={styles.emptySub}>Tap + below to add an assignment, exam, or presentation.</Text>
        </View>
      ) : (
        prioritized.map((task) => {
          const score = task.priorityScore ?? 50;
          const badgeColor =
            score >= 80 ? COLORS.danger : score >= 60 ? COLORS.warning : COLORS.primary;
          const hasBlocks = (task.studyBlocks?.length || 0) > 0;

          return (
            <TouchableOpacity
              key={task._id}
              style={[styles.taskCard, { borderLeftColor: task.color || COLORS.primary }]}
              onPress={() => onEditTask(task)}
              activeOpacity={0.85}
            >
              <View style={styles.taskTop}>
                <View style={styles.coursePill}>
                  <Text style={[styles.courseText, { color: task.color || COLORS.primary }]}>{task.courseCode}</Text>
                </View>
                <View style={[styles.scorePill, { backgroundColor: `${badgeColor}18` }]}>
                  <Text style={[styles.scoreText, { color: badgeColor }]}>
                    Score {score} • {task.urgencyLabel || task.priority.toUpperCase()}
                  </Text>
                </View>
              </View>

              <Text style={styles.taskTitle}>{task.title}</Text>

              <View style={styles.taskMeta}>
                <Text style={styles.metaText}>
                  Due: {formatShortDate(task.dueDate)} at {formatTime(task.dueDate)}
                </Text>
                <Text style={styles.metaText}>
                  {task.completedHours}/{task.estimatedHours}h • {task.type}
                </Text>
              </View>

              <View style={styles.taskFooter}>
                <View style={styles.planStatus}>
                  <Ionicons
                    name={hasBlocks ? 'time' : 'alert-circle-outline'}
                    size={15}
                    color={hasBlocks ? COLORS.success : COLORS.warning}
                  />
                  <Text style={{ fontSize: 12, color: hasBlocks ? COLORS.success : COLORS.warning, fontWeight: '600' }}>
                    {hasBlocks ? `${task.studyBlocks.length} study blocks allocated` : 'Not yet scheduled'}
                  </Text>
                </View>

                <TouchableOpacity style={styles.doneBtn} onPress={() => onToggleComplete(task)}>
                  <Ionicons name="checkmark-done" size={16} color={COLORS.primary} />
                  <Text style={styles.doneBtnText}>Mark Done</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        })
      )}

      {/* Completed Count Footer */}
      {tasks.some((t) => t.status === 'completed') && (
        <Text style={styles.completedFooter}>
          + {tasks.filter((t) => t.status === 'completed').length} completed tasks in history
        </Text>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 16,
  },
  assistantCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 18,
    marginTop: 12,
    marginBottom: 18,
    elevation: 4,
  },
  assistantTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  greeting: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subGreeting: {
    fontSize: 13,
    color: '#E0E7FF',
    marginTop: 2,
  },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  warningBox: {
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  warningTitle: {
    color: '#FDE047',
    fontWeight: '700',
    fontSize: 13,
  },
  warningBody: {
    color: '#F9FAFB',
    fontSize: 13,
    lineHeight: 18,
  },
  warningActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  whiteBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  whiteBtnText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  ghostBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: '#C7D2FE',
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionHint: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  taskCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 5,
    elevation: 1,
  },
  taskTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  coursePill: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  courseText: {
    fontSize: 11,
    fontWeight: '800',
  },
  scorePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  scoreText: {
    fontSize: 11,
    fontWeight: '700',
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  taskMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.bg,
    paddingTop: 8,
  },
  planStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  doneBtnText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 8,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  completedFooter: {
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
});
