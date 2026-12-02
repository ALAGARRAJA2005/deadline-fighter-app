import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DailyWorkload, OverviewResponse, TaskItem } from '../types';
import { COLORS, formatTime, toLocalDateKey } from '../theme';

interface Props {
  overview: OverviewResponse | null;
  tasks: TaskItem[];
  onEditTask: (task: TaskItem) => void;
  onToggleStudyBlock: (taskId: string, blockId: string, completed: boolean) => void;
  onAutoSchedule: () => void;
}

export const CalendarScreen: React.FC<Props> = ({
  overview,
  tasks,
  onEditTask,
  onToggleStudyBlock,
  onAutoSchedule,
}) => {
  const days: DailyWorkload[] = overview?.workload.dailyBreakdown || [];
  const [selectedKey, setSelectedKey] = useState<string>(() => toLocalDateKey(new Date()));

  const activeKey = days.some((d) => d.dateKey === selectedKey)
    ? selectedKey
    : days[0]?.dateKey || toLocalDateKey(new Date());

  const dayDeadlines = useMemo(
    () =>
      tasks.filter(
        (t) => toLocalDateKey(t.dueDate) === activeKey && t.status !== 'completed'
      ),
    [tasks, activeKey]
  );

  const dayStudyBlocks = useMemo(() => {
    const items: Array<{ task: TaskItem; block: TaskItem['studyBlocks'][number] }> = [];
    for (const task of tasks) {
      if (task.status === 'completed') continue;
      for (const block of task.studyBlocks || []) {
        if (block.dateKey === activeKey) {
          items.push({ task, block });
        }
      }
    }
    return items.sort(
      (a, b) => new Date(a.block.startTime).getTime() - new Date(b.block.startTime).getTime()
    );
  }, [tasks, activeKey]);

  const selectedDayInfo = days.find((d) => d.dateKey === activeKey);

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.heading}>Assignment & Exam Calendar</Text>
        <TouchableOpacity style={styles.autoBtn} onPress={onAutoSchedule}>
          <Ionicons name="sparkles" size={14} color="#FFFFFF" />
          <Text style={styles.autoBtnText}>Auto-Allocate</Text>
        </TouchableOpacity>
      </View>

      {/* Horizontal 14-day Strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        {days.map((d) => {
          const isSelected = d.dateKey === activeKey;
          const dateObj = new Date(`${d.dateKey}T12:00:00`);
          const weekday = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
          const dayNum = dateObj.getDate();

          let dotColor = 'transparent';
          if (d.overloaded) dotColor = COLORS.danger;
          else if (d.dueTaskCount > 0 || d.scheduledStudyHours > 0) dotColor = COLORS.success;

          return (
            <TouchableOpacity
              key={d.dateKey}
              style={[
                styles.dayChip,
                isSelected && styles.dayChipActive,
                d.overloaded && !isSelected && styles.dayChipOverloaded,
              ]}
              onPress={() => setSelectedKey(d.dateKey)}
            >
              <Text style={[styles.weekday, isSelected && { color: '#E0E7FF' }]}>{weekday}</Text>
              <Text style={[styles.dayNum, isSelected && { color: '#FFFFFF' }]}>{dayNum}</Text>
              <View style={[styles.dot, { backgroundColor: isSelected ? '#FFFFFF' : dotColor }]} />
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 95 }}>
        {selectedDayInfo && (
          <View style={styles.summaryBar}>
            <Text style={styles.summaryTitle}>{selectedDayInfo.label}</Text>
            <Text
              style={[
                styles.summaryBadge,
                { color: selectedDayInfo.overloaded ? COLORS.danger : COLORS.primary },
              ]}
            >
              {selectedDayInfo.dueTaskCount} due • {selectedDayInfo.scheduledStudyHours}h study planned
            </Text>
          </View>
        )}

        <Text style={styles.subTitle}>Deadlines Due This Day</Text>
        {dayDeadlines.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No deadlines due on {activeKey}.</Text>
          </View>
        ) : (
          dayDeadlines.map((t) => (
            <TouchableOpacity
              key={t._id}
              style={[styles.deadlineCard, { borderLeftColor: t.color || COLORS.primary }]}
              onPress={() => onEditTask(t)}
            >
              <View style={styles.deadlineRow}>
                <Text style={[styles.courseTag, { color: t.color || COLORS.primary }]}>{t.courseCode}</Text>
                <Text style={styles.timeTag}>Due {formatTime(t.dueDate)}</Text>
              </View>
              <Text style={styles.deadlineTitle}>{t.title}</Text>
              <Text style={styles.deadlineMeta}>
                {t.type.toUpperCase()} • {t.estimatedHours}h estimated • {t.weightPercentage}% grade
              </Text>
            </TouchableOpacity>
          ))
        )}

        <Text style={[styles.subTitle, { marginTop: 18 }]}>Allocated Study Time Blocks</Text>
        {dayStudyBlocks.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              No study blocks allocated for this day yet. Tap "Auto-Allocate" above to balance your schedule!
            </Text>
          </View>
        ) : (
          dayStudyBlocks.map(({ task, block }) => (
            <TouchableOpacity
              key={block._id || `${task._id}-${block.startTime}`}
              style={[styles.blockCard, block.completed && { opacity: 0.6 }]}
              onPress={() => block._id && onToggleStudyBlock(task._id, block._id, !block.completed)}
            >
              <Ionicons
                name={block.completed ? 'checkbox' : 'square-outline'}
                size={22}
                color={block.completed ? COLORS.success : COLORS.primary}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.blockTitle, block.completed && { textDecorationLine: 'line-through' }]}>
                  {task.courseCode}: {task.title}
                </Text>
                <Text style={styles.blockMeta}>
                  {formatTime(block.startTime)} – {formatTime(block.endTime)} ({block.hours}h session)
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  autoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  autoBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  strip: {
    maxHeight: 78,
  },
  dayChip: {
    width: 54,
    height: 68,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dayChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dayChipOverloaded: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerSoft,
  },
  weekday: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  dayNum: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    marginVertical: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  summaryBar: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 13,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  summaryBadge: {
    fontSize: 12,
    fontWeight: '700',
  },
  subTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptyBox: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  deadlineCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    borderLeftWidth: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  deadlineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  courseTag: {
    fontSize: 12,
    fontWeight: '800',
  },
  timeTag: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  deadlineTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  deadlineMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  blockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 13,
    marginBottom: 8,
  },
  blockTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  blockMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
