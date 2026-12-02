import React, { useEffect, useState } from 'react';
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
import { getServerUrl, updatePreferences } from '../services/api';
import { ServerModal } from '../components/ServerModal';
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
  const [serverUrl, setServerUrlState] = useState('');
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getServerUrl().then(setServerUrlState);
  }, []);

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      const res = await updatePreferences({
        dailyMaxHours: Number(dailyMaxHours) || 5,
        dailyMaxDeadlines: Number(dailyMaxDeadlines) || 2,
        reminderLeadMinutes: Number(reminderLeadMinutes) || 180,
      });
      onUserUpdated(res.user);
      Alert.alert('Saved', 'Workload & reminder preferences updated.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update preferences');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncReminders = async () => {
    const count = await syncTaskReminders(tasks);
    Alert.alert('Reminders Synced', `Scheduled ${count} submission reminder notifications on this device.`);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 95 }}>
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Conflict & Workload Thresholds</Text>

        <Text style={styles.label}>Daily Max Study/Work Hours (triggers Overloaded Day)</Text>
        <TextInput
          style={styles.input}
          value={dailyMaxHours}
          onChangeText={setDailyMaxHours}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Max Deadlines Per Day</Text>
        <TextInput
          style={styles.input}
          value={dailyMaxDeadlines}
          onChangeText={setDailyMaxDeadlines}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Submission Reminder Lead Time (minutes before due)</Text>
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

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Notifications & Server</Text>

        <TouchableOpacity style={styles.rowBtn} onPress={handleSyncReminders}>
          <Ionicons name="notifications-outline" size={20} color={COLORS.primary} />
          <Text style={styles.rowBtnText}>Reschedule Local Submission Reminders</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.rowBtn} onPress={() => setServerModalOpen(true)}>
          <Ionicons name="cloud-outline" size={20} color={COLORS.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.rowBtnText}>Backend Express URL</Text>
            <Text style={styles.serverSub} numberOfLines={1}>
              {serverUrl}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
        <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <ServerModal
        visible={serverModalOpen}
        onClose={() => setServerModalOpen(false)}
        onSaved={(u) => setServerUrlState(u)}
      />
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
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 20,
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
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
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
  },
  rowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.bg,
  },
  rowBtnText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  serverSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 14,
    paddingVertical: 14,
  },
  logoutText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: 15,
  },
});
