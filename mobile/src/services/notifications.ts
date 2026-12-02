import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { TaskItem } from '../types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('deadlines', {
      name: 'Deadline Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2529D8',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  return finalStatus === 'granted';
}

export async function syncTaskReminders(tasks: TaskItem[]): Promise<number> {
  if (Platform.OS === 'web') return 0;

  const granted = await ensureNotificationPermissions();
  if (!granted) return 0;

  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = Date.now();
  let scheduledCount = 0;

  for (const task of tasks) {
    if (task.status === 'completed' || !task.reminderEnabled) continue;

    const dueMs = new Date(task.dueDate).getTime();
    const offsets = task.reminderOffsetsMinutes?.length ? task.reminderOffsetsMinutes : [1440, 180];

    for (const offsetMinutes of offsets) {
      const triggerMs = dueMs - offsetMinutes * 60 * 1000;
      if (triggerMs > now + 15000) {
        const hoursLabel =
          offsetMinutes >= 60 ? `${Math.round(offsetMinutes / 60)}h` : `${offsetMinutes}m`;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: `${task.courseCode}: ${task.title}`,
            body: `Submission deadline in ${hoursLabel} (${task.estimatedHours}h est.)`,
            data: { taskId: task._id },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(triggerMs),
            channelId: 'deadlines',
          },
        });
        scheduledCount += 1;
      }
    }
  }

  return scheduledCount;
}
