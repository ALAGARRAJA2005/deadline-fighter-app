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
      Alert.alert('Sync Error', err?.message || 'Could not refresh deadlines.');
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
        res.appliedCount > 0
          ? `Allocated study blocks across ${res.appliedCount} active tasks to reduce deadline overload.`
          : 'Add active deadlines first to generate study time blocks.'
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

  const topPad = Platform.OS === 'android' ? RNStatusBar.currentHeight || 28 : 44;

  if (booting) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.safe, { paddingTop: topPad }]}>
        <StatusBar style="dark" />
        <AuthScreen onAuthenticated={(u) => setUser(u)} />
      </View>
    );
  }

  const conflictCount = overview?.conflicts.length || 0;

  return (
    <View style={[styles.safe, { paddingTop: topPad }]}>
      <StatusBar style="dark" />

      {/* Top App Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoMini}>
            <Ionicons name="calendar" size={16} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.headerTitle}>DeadlineFighter</Text>
            <Text style={styles.headerSub}>Academic Planner</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={loadData} style={styles.iconBtn}>
            <Ionicons name="refresh" size={19} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('settings')}
            style={styles.avatarBadge}
          >
            <Text style={styles.avatarBadgeText}>{user.name.slice(0, 1).toUpperCase()}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1 }}>
        {activeTab === 'dashboard' && (
          <DashboardScreen
            user={user}
            overview={overview}
            tasks={tasks}
            refreshing={refreshing}
            onRefresh={loadData}
            onAddTask={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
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
        activeOpacity={0.85}
        onPress={() => {
          setEditingTask(null);
          setTaskModalOpen(true);
        }}
      >
        <Ionicons name="add" size={26} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Polished Bottom Navigation Bar */}
      <View style={styles.tabBar}>
        <TabButton
          icon={activeTab === 'dashboard' ? 'home' : 'home-outline'}
          label="Overview"
          active={activeTab === 'dashboard'}
          onPress={() => setActiveTab('dashboard')}
        />
        <TabButton
          icon={activeTab === 'calendar' ? 'calendar' : 'calendar-outline'}
          label="Calendar"
          active={activeTab === 'calendar'}
          onPress={() => setActiveTab('calendar')}
        />
        <TabButton
          icon={activeTab === 'conflicts' ? 'warning' : 'warning-outline'}
          label="Conflicts"
          badge={conflictCount > 0 ? conflictCount : undefined}
          active={activeTab === 'conflicts'}
          onPress={() => setActiveTab('conflicts')}
        />
        <TabButton
          icon={activeTab === 'settings' ? 'settings' : 'settings-outline'}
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
  <TouchableOpacity style={styles.tabBtn} onPress={onPress} activeOpacity={0.75}>
    <View style={[styles.tabIconPill, active && styles.tabIconPillActive]}>
      <Ionicons name={icon} size={20} color={active ? COLORS.primary : COLORS.textMuted} />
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
    paddingVertical: 11,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMini: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarBadgeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 84,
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
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: 8,
    elevation: 8,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 16,
  },
  tabIconPillActive: {
    backgroundColor: COLORS.primarySoft,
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
    top: 0,
    right: 4,
    backgroundColor: COLORS.danger,
    borderRadius: 9,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
});
