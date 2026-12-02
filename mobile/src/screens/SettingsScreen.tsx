import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { updatePreferences } from '../services/api';
import { TaskItem, UserProfile } from '../types';
import { syncTaskReminders } from '../services/notifications';
import { COLORS } from '../theme';

interface Props {
  user: UserProfile;
  tasks: TaskItem[];
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => void;
}

export const SettingsScreen: React.FC<Props> = ({ user, tasks, onUserUpdated, onLogout }) => {
  const [dailyMaxHours, setDailyMaxHours] = useState(String(user.dailyMaxHours));
  const [dailyMaxDeadlines, setDailyMaxDeadlines] = useState(String(user.dailyMaxDeadlines));
  const [reminderLeadMinutes, setReminderLeadMinutes] = useState(String(user.reminderLeadMinutes));
  const [saving, setSaving] = useState(false);

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      const res = await updatePreferences({
        dailyMaxHours: Number(dailyMaxHours) || 5,
        dailyMaxDeadlines: Number(dailyMaxDeadlines) || 2,
        reminderLeadMinutes: Number(reminderLeadMinutes) || 180,
      });
      onUserUpdated(res.user);
      Alert.alert('Saved', 'Your workload limits and reminder settings have been updated.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update preferences');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncReminders = async () => {
    const count = await syncTaskReminders(tasks);
    Alert.alert(
      'Reminders Updated',
      `Scheduled ${count} submission reminder notifications on this device.`
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
      {/* Profile Card */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
          <View style={styles.pillRow}>
            <View style={styles.miniPill}>
              <Text style={styles.miniPillText}>{user.studyHoursLogged}h studied</Text>
            </View>
            <View style={styles.miniPill}>
              <Text style={styles.miniPillText}>{user.tasksCompletedCount} done</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Workload & Conflict Rules */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Workload & Conflict Thresholds</Text>
        <Text style={styles.cardSub}>
          Customize when DeadlineFighter warns you about overloaded study days.
        </Text>

        <Text style={styles.label}>Daily Max Study Hours</Text>
        <TextInput
          style={styles.input}
          value={dailyMaxHours}
          onChangeText={setDailyMaxHours}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Max Deadlines Allowed Per Day</Text>
        <TextInput
          style={styles.input}
          value={dailyMaxDeadlines}
          onChangeText={setDailyMaxDeadlines}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Reminder Lead Time (Minutes Before Due)</Text>
        <TextInput
          style={styles.input}
          value={reminderLeadMinutes}
          onChangeText={setReminderLeadMinutes}
          keyboardType="numeric"
        />

        <TouchableOpacity style={styles.saveBtn} onPress={handleSavePrefs} disabled={saving}>
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>Save Preferences</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Notifications */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Submission Reminders</Text>
        <TouchableOpacity style={styles.rowBtn} onPress={handleSyncReminders}>
          <View style={styles.rowIcon}>
            <Ionicons name="notifications-outline" size={18} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowBtnText}>Reschedule Device Notifications</Text>
            <Text style={styles.rowBtnSub}>Sync alerts for all upcoming pending deadlines</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
        <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  name: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  email: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  miniPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  miniPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 12,
    color: COLORS.text,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  rowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  rowBtnSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    paddingVertical: 14,
  },
  logoutText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: 15,
  },
});
