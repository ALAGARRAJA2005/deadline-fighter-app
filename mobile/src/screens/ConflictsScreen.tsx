import React, { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { OverviewResponse } from '../types';
import { COLORS, formatTime } from '../theme';

interface Props {
  overview: OverviewResponse | null;
  refreshing: boolean;
  onRefresh: () => void;
  onApplySchedule: () => Promise<void>;
}

export const ConflictsScreen: React.FC<Props> = ({
  overview,
  refreshing,
  onRefresh,
  onApplySchedule,
}) => {
  const [applying, setApplying] = useState(false);

  const conflicts = overview?.conflicts || [];
  const workload = overview?.workload;
  const plan = overview?.schedulePlan;
  const days = workload?.dailyBreakdown.slice(0, 10) || [];

  const handleApply = async () => {
    setApplying(true);
    try {
      await onApplySchedule();
    } finally {
      setApplying(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16, paddingBottom: 95 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      {/* Workload Analysis Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>10-Day Workload Analysis</Text>
          <Text style={styles.limitTag}>Limit: {plan?.dailyMaxHours || 5}h/day</Text>
        </View>

        {days.map((d) => {
          const pct = Math.min(100, d.loadPercentage);
          const barColor = d.overloaded ? COLORS.danger : pct >= 75 ? COLORS.warning : COLORS.primary;
          return (
            <View key={d.dateKey} style={styles.barRow}>
              <Text style={styles.barLabel}>{d.label.split(',')[0]}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${Math.max(4, pct)}%`, backgroundColor: barColor }]} />
              </View>
              <Text style={[styles.barHours, d.overloaded && { color: COLORS.danger, fontWeight: '800' }]}>
                {Math.max(d.dueHours, d.scheduledStudyHours)}h
              </Text>
            </View>
          );
        })}
      </View>

      {/* Detected Conflicts */}
      <Text style={styles.sectionTitle}>Detected Deadline Conflicts ({conflicts.length})</Text>
      {conflicts.length === 0 ? (
        <View style={styles.cleanCard}>
          <Ionicons name="shield-checkmark" size={32} color={COLORS.success} />
          <Text style={styles.cleanTitle}>No Deadline Conflicts</Text>
          <Text style={styles.cleanSub}>Your upcoming deadlines are balanced within your daily threshold.</Text>
        </View>
      ) : (
        conflicts.map((c) => {
          const isCritical = c.severity === 'critical';
          return (
            <View
              key={c.id}
              style={[
                styles.conflictCard,
                { borderLeftColor: isCritical ? COLORS.danger : COLORS.warning },
              ]}
            >
              <View style={styles.conflictTop}>
                <View
                  style={[
                    styles.severityPill,
                    { backgroundColor: isCritical ? COLORS.dangerSoft : COLORS.warningSoft },
                  ]}
                >
                  <Text style={{ color: isCritical ? COLORS.danger : COLORS.warning, fontSize: 11, fontWeight: '800' }}>
                    {c.severity.toUpperCase()} • {c.type.replace(/_/g, ' ')}
                  </Text>
                </View>
                <Text style={styles.dateBadge}>{c.dateKey}</Text>
              </View>

              <Text style={styles.conflictReason}>{c.reason}</Text>

              {c.tasks.map((t) => (
                <View key={t._id} style={styles.conflictTaskRow}>
                  <Text style={styles.conflictTaskCourse}>{t.courseCode}</Text>
                  <Text style={styles.conflictTaskTitle} numberOfLines={1}>
                    {t.title}
                  </Text>
                  <Text style={styles.conflictTaskTime}>{formatTime(t.dueDate)}</Text>
                </View>
              ))}
            </View>
          );
        })
      )}

      {/* Overloaded-Day Schedule Recommender */}
      <View style={[styles.card, { marginTop: 14 }]}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Recommended Better Schedule</Text>
            <Text style={styles.recSub}>
              Spreads work across lighter preceding days so you avoid overloaded due dates.
            </Text>
          </View>
        </View>

        {(plan?.recommendations || []).length === 0 ? (
          <Text style={styles.emptyRec}>No rescheduling needed right now.</Text>
        ) : (
          <>
            {plan?.recommendations.map((rec) => (
              <View key={rec.taskId} style={styles.recItem}>
                <Ionicons name="arrow-forward-circle" size={18} color={COLORS.primary} style={{ marginTop: 1 }} />
                <Text style={styles.recText}>{rec.message}</Text>
              </View>
            ))}

            <TouchableOpacity style={styles.applyBtn} onPress={handleApply} disabled={applying}>
              {applying ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.applyBtnText}>Apply Recommended Study Schedule</Text>
                </>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  limitTag: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  barLabel: {
    width: 78,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  barTrack: {
    flex: 1,
    height: 10,
    backgroundColor: COLORS.bg,
    borderRadius: 6,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 6,
  },
  barHours: {
    width: 38,
    textAlign: 'right',
    fontSize: 12,
    color: COLORS.text,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  cleanCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    marginBottom: 12,
  },
  cleanTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 6,
  },
  cleanSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 3,
  },
  conflictCard: {
    backgroundColor: COLORS.card,
    borderRadius: 15,
    padding: 14,
    borderLeftWidth: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  conflictTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  severityPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  dateBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  conflictReason: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  conflictTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 4,
    gap: 8,
  },
  conflictTaskCourse: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  conflictTaskTitle: {
    flex: 1,
    fontSize: 12,
    color: COLORS.text,
  },
  conflictTaskTime: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  recSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  emptyRec: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  recItem: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  recText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 18,
  },
  applyBtn: {
    marginTop: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 13,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
