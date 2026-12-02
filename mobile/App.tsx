import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import {
  applyRecommendedSchedule,
  createTask,
  deleteTask,
  fetchMe,
  fetchOverview,
  fetchTasks,
  getAuthToken,
  setAuthToken,
  toggleStudyBlock,
  updateTask,
} from './src/services/api';
import { syncTaskReminders } from './src/services/notifications';
import { OverviewResponse, TaskItem, UserProfile } from './src/types';
import { AuthScreen } from './src/screens/AuthScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { ConflictsScreen } from './src/screens/ConflictsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TaskModal } from './src/components/TaskModal';
import { COLORS } from './src/theme';

type TabKey = 'dashboard' | 'calendar' | 'conflicts' | 'settings';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  const loadData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [tasksRes, overviewRes] = await Promise.all([
        fetchTasks('priority'),
        fetchOverview(),
      ]);
      setTasks(tasksRes.tasks);
      setOverview(overviewRes);
      syncTaskReminders(tasksRes.tasks).catch(() => {});
    } catch (err: any) {
      Alert.alert('Sync Error', err?.message || 'Could not load tasks from server.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const token = await getAuthToken();
        if (token) {
          const res = await fetchMe();
          setUser(res.user);
        }
      } catch {
        await setAuthToken(null);
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  const handleSaveTask = async (payload: Partial<TaskItem>) => {
    if (editingTask) {
      await updateTask(editingTask._id, payload);
    } else {
      await createTask(payload);
    }
    await loadData();
  };

  const handleToggleComplete = async (task: TaskItem) => {
    await updateTask(task._id, {
      status: task.status === 'completed' ? 'pending' : 'completed',
    });
    const meRes = await fetchMe();
    setUser(meRes.user);
    await loadData();
  };

  const handleToggleStudyBlock = async (taskId: string, blockId: string, completed: boolean) => {
    await toggleStudyBlock(taskId, blockId, completed);
    const meRes = await fetchMe();
    setUser(meRes.user);
    await loadData();
  };

  const handleAutoSchedule = async () => {
    try {
      const res = await applyRecommendedSchedule();
      await loadData();
      Alert.alert(
        'Schedule Balanced',
        `Allocated study blocks across ${res.appliedCount} active tasks to reduce deadline overload!`
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to apply recommended schedule');
    }
  };

  const handleEditTask = (task: TaskItem) => {
    Alert.alert(task.title, `${task.courseCode} • ${task.estimatedHours}h`, [
      { text: 'Edit Details', onPress: () => { setEditingTask(task); setTaskModalOpen(true); } },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteTask(task._id);
          await loadData();
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleLogout = async () => {
    await setAuthToken(null);
    setUser(null);
    setTasks([]);
    setOverview(null);
  };

  if (booting) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.safe, { paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 28 : 44 }]}>
        <StatusBar style="dark" />
        <AuthScreen onAuthenticated={(u) => setUser(u)} />
      </View>
    );
  }

  const conflictCount = overview?.conflicts.length || 0;

  return (
    <View style={[styles.safe, { paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 28 : 44 }]}>
      <StatusBar style="dark" />
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.logoMini}>
              <Ionicons name="calendar-clear" size={16} color="#FFFFFF" />
            </View>
            <Text style={styles.headerTitle}>DeadlineFighter</Text>
          </View>
          <TouchableOpacity onPress={loadData} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Active Screen */}
        <View style={{ flex: 1 }}>
          {activeTab === 'dashboard' && (
            <DashboardScreen
              user={user}
              overview={overview}
              tasks={tasks}
              refreshing={refreshing}
              onRefresh={loadData}
              onOpenConflicts={() => setActiveTab('conflicts')}
              onEditTask={handleEditTask}
              onToggleComplete={handleToggleComplete}
              onAutoSchedule={handleAutoSchedule}
            />
          )}
          {activeTab === 'calendar' && (
            <CalendarScreen
              overview={overview}
              tasks={tasks}
              onEditTask={handleEditTask}
              onToggleStudyBlock={handleToggleStudyBlock}
              onAutoSchedule={handleAutoSchedule}
            />
          )}
          {activeTab === 'conflicts' && (
            <ConflictsScreen
              overview={overview}
              refreshing={refreshing}
              onRefresh={loadData}
              onApplySchedule={handleAutoSchedule}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsScreen
              user={user}
              tasks={tasks}
              onUserUpdated={setUser}
              onLogout={handleLogout}
            />
          )}
        </View>

        {/* Floating Add Deadline Button */}
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            setEditingTask(null);
            setTaskModalOpen(true);
          }}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Bottom Navigation Bar */}
        <View style={styles.tabBar}>
          <TabButton
            icon="home"
            label="Overview"
            active={activeTab === 'dashboard'}
            onPress={() => setActiveTab('dashboard')}
          />
          <TabButton
            icon="calendar"
            label="Calendar"
            active={activeTab === 'calendar'}
            onPress={() => setActiveTab('calendar')}
          />
          <TabButton
            icon="warning"
            label="Conflicts"
            badge={conflictCount > 0 ? conflictCount : undefined}
            active={activeTab === 'conflicts'}
            onPress={() => setActiveTab('conflicts')}
          />
          <TabButton
            icon="settings"
            label="Settings"
            active={activeTab === 'settings'}
            onPress={() => setActiveTab('settings')}
          />
        </View>

        <TaskModal
          visible={taskModalOpen}
          initialTask={editingTask}
          onClose={() => setTaskModalOpen(false)}
          onSubmit={handleSaveTask}
        />
    </View>
  );
}

interface TabBtnProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active: boolean;
  badge?: number;
  onPress: () => void;
}

const TabButton: React.FC<TabBtnProps> = ({ icon, label, active, badge, onPress }) => (
  <TouchableOpacity style={styles.tabBtn} onPress={onPress}>
    <View>
      <Ionicons name={icon} size={22} color={active ? COLORS.primary : COLORS.textMuted} />
      {badge !== undefined && (
        <View style={styles.tabBadge}>
          <Text style={styles.tabBadgeText}>{badge}</Text>
        </View>
      )}
    </View>
    <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoMini: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  refreshBtn: {
    padding: 6,
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 76,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 8,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: COLORS.danger,
    borderRadius: 9,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
});
