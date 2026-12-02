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
  onAddTask: () => void;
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
  onAddTask,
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
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
      }
    >
      {/* Hero Summary Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Welcome back, {user.name.split(' ')[0]}</Text>
            <Text style={styles.subGreeting}>
              {workload?.totalActiveTasks || 0} active deadlines • {workload?.totalRemainingHours || 0}h workload left
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.conflictBadge,
              conflicts.length > 0 && { backgroundColor: 'rgba(239,68,68,0.28)' },
            ]}
            onPress={onOpenConflicts}
          >
            <Ionicons
              name={conflicts.length > 0 ? 'warning' : 'shield-checkmark'}
              size={14}
              color="#FFFFFF"
            />
            <Text style={styles.badgeText}>
              {conflicts.length} {conflicts.length === 1 ? 'Conflict' : 'Conflicts'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Deadline Warning Banner */}
        {(unplanned.length > 0 || conflicts.length > 0) && (
          <View style={styles.warningBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Ionicons name="alert-circle" size={16} color="#FDE047" />
              <Text style={styles.warningTitle}>Attention Needed</Text>
            </View>
            <Text style={styles.warningBody}>
              {conflicts.length > 0
                ? conflicts[0].reason
                : `${unplanned[0].courseCode} (${unplanned[0].title}) is due within 3 days with no study blocks allocated.`}
            </Text>
            <View style={styles.warningActions}>
              <TouchableOpacity style={styles.whiteBtn} onPress={onAutoSchedule}>
                <Text style={styles.whiteBtnText}>Auto-Balance Schedule</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.ghostBtn} onPress={onOpenConflicts}>
                <Text style={styles.ghostBtnText}>Inspect</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Achievement & Workload Metrics */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>
              {overview?.achievements.studyHoursLogged ?? user.studyHoursLogged}h
            </Text>
            <Text style={styles.statLabel}>Study Logged</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>
              {overview?.achievements.tasksCompletedCount ?? user.tasksCompletedCount}
            </Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{workload?.overloadedDaysCount ?? 0}</Text>
            <Text style={styles.statLabel}>Overloaded Days</Text>
          </View>
        </View>
      </View>

      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Smart Task Prioritization</Text>
        <Text style={styles.sectionHint}>Ranked by urgency & weight</Text>
      </View>

      {prioritized.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="calendar-outline" size={32} color={COLORS.primary} />
          </View>
          <Text style={styles.emptyTitle}>No Active Deadlines Yet</Text>
          <Text style={styles.emptySub}>
            Add your upcoming assignments, exams, or presentations to detect conflicts and build a balanced study plan.
          </Text>
          <TouchableOpacity style={styles.emptyCta} onPress={onAddTask}>
            <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.emptyCtaText}>Add Your First Deadline</Text>
          </TouchableOpacity>
        </View>
      ) : (
        prioritized.map((task) => {
          const score = task.priorityScore ?? 50;
          const badgeColor =
            score >= 80 ? COLORS.danger : score >= 60 ? COLORS.warning : COLORS.primary;
          const hasBlocks = (task.studyBlocks?.length || 0) > 0;
          const progressPct = Math.min(
            100,
            Math.round(((task.completedHours || 0) / Math.max(0.5, task.estimatedHours)) * 100)
          );

          return (
            <TouchableOpacity
              key={task._id}
              style={[styles.taskCard, { borderLeftColor: task.color || COLORS.primary }]}
              onPress={() => onEditTask(task)}
              activeOpacity={0.85}
            >
              <View style={styles.taskTop}>
                <View style={styles.coursePill}>
                  <Text style={[styles.courseText, { color: task.color || COLORS.primary }]}>
                    {task.courseCode}
                  </Text>
                </View>
                <View style={[styles.scorePill, { backgroundColor: `${badgeColor}15` }]}>
                  <Text style={[styles.scoreText, { color: badgeColor }]}>
                    Score {score} • {task.urgencyLabel || task.priority.toUpperCase()}
                  </Text>
                </View>
              </View>

              <Text style={styles.taskTitle}>{task.title}</Text>

              <View style={styles.taskMeta}>
                <View style={styles.metaItem}>
                  <Ionicons name="calendar-outline" size={13} color={COLORS.textMuted} />
                  <Text style={styles.metaText}>
                    {formatShortDate(task.dueDate)}, {formatTime(task.dueDate)}
                  </Text>
                </View>
                <Text style={styles.metaText}>
                  {task.completedHours}/{task.estimatedHours}h • {task.type}
                </Text>
              </View>

              {/* Progress Bar */}
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.max(4, progressPct)}%`, backgroundColor: task.color || COLORS.primary },
                  ]}
                />
              </View>

              <View style={styles.taskFooter}>
                <View style={styles.planStatus}>
                  <Ionicons
                    name={hasBlocks ? 'checkmark-circle' : 'time-outline'}
                    size={15}
                    color={hasBlocks ? COLORS.success : COLORS.warning}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      color: hasBlocks ? COLORS.success : COLORS.warning,
                      fontWeight: '600',
                    }}
                  >
                    {hasBlocks ? `${task.studyBlocks.length} study blocks` : 'Needs study plan'}
                  </Text>
                </View>

                <TouchableOpacity style={styles.doneBtn} onPress={() => onToggleComplete(task)}>
                  <Ionicons name="checkmark-done" size={15} color={COLORS.primary} />
                  <Text style={styles.doneBtnText}>Mark Done</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        })
      )}

      {tasks.some((t) => t.status === 'completed') && (
        <Text style={styles.completedFooter}>
          + {tasks.filter((t) => t.status === 'completed').length} completed deadlines archived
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
  heroCard: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: 20,
    padding: 18,
    marginTop: 12,
    marginBottom: 18,
    elevation: 4,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  greeting: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  subGreeting: {
    fontSize: 13,
    color: '#C7D2FE',
    marginTop: 3,
  },
  conflictBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  warningBox: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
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
    color: '#F8FAFC',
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
    color: COLORS.primaryDark,
    fontWeight: '700',
    fontSize: 12,
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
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
    borderTopColor: 'rgba(255,255,255,0.16)',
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
    height: 26,
    backgroundColor: 'rgba(255,255,255,0.18)',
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
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 1,
  },
  taskTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  coursePill: {
    backgroundColor: COLORS.surfaceMuted,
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
    alignItems: 'center',
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  progressTrack: {
    height: 5,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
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
    borderRadius: 18,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 16,
  },
  emptyCtaText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  completedFooter: {
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 6,
  },
});
