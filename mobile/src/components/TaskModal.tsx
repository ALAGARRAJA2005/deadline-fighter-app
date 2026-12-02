import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TaskItem, TaskPriority, TaskType } from '../types';
import { COLORS, toLocalDateKey } from '../theme';

interface Props {
  visible: boolean;
  initialTask?: TaskItem | null;
  onClose: () => void;
  onSubmit: (payload: Partial<TaskItem>) => Promise<void>;
}

const TYPES: TaskType[] = ['assignment', 'exam', 'presentation', 'submission', 'project'];
const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high', 'critical'];

export const TaskModal: React.FC<Props> = ({ visible, initialTask, onClose, onSubmit }) => {
  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [type, setType] = useState<TaskType>('assignment');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('14:00');
  const [estimatedHours, setEstimatedHours] = useState('3');
  const [weightPercentage, setWeightPercentage] = useState('15');
  const [priority, setPriority] = useState<TaskPriority>('high');
  const [color, setColor] = useState(COLORS.coursePalette[0]);
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (initialTask) {
      const due = new Date(initialTask.dueDate);
      setTitle(initialTask.title);
      setCourseCode(initialTask.courseCode);
      setType(initialTask.type);
      setDateStr(toLocalDateKey(due));
      setTimeStr(
        `${String(due.getHours()).padStart(2, '0')}:${String(due.getMinutes()).padStart(2, '0')}`
      );
      setEstimatedHours(String(initialTask.estimatedHours));
      setWeightPercentage(String(initialTask.weightPercentage));
      setPriority(initialTask.priority);
      setColor(initialTask.color || COLORS.coursePalette[0]);
      setNotes(initialTask.notes || '');
      setReminderEnabled(initialTask.reminderEnabled);
    } else {
      const twoDaysLater = new Date();
      twoDaysLater.setDate(twoDaysLater.getDate() + 2);
      setTitle('');
      setCourseCode('');
      setType('assignment');
      setDateStr(toLocalDateKey(twoDaysLater));
      setTimeStr('17:00');
      setEstimatedHours('3');
      setWeightPercentage('15');
      setPriority('high');
      setColor(COLORS.coursePalette[0]);
      setNotes('');
      setReminderEnabled(true);
    }
  }, [visible, initialTask]);

  const handleSave = async () => {
    if (!title.trim() || !courseCode.trim()) {
      Alert.alert('Missing fields', 'Please enter both task title and course code.');
      return;
    }

    const parsedDate = new Date(`${dateStr.trim()}T${timeStr.trim()}:00`);
    if (isNaN(parsedDate.getTime())) {
      Alert.alert('Invalid Date/Time', 'Use YYYY-MM-DD for date and HH:MM (24h) for time.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        courseCode: courseCode.trim().toUpperCase(),
        type,
        dueDate: parsedDate.toISOString(),
        estimatedHours: Math.max(0.5, Number(estimatedHours) || 2),
        weightPercentage: Math.min(100, Math.max(0, Number(weightPercentage) || 10)),
        priority,
        color,
        notes: notes.trim(),
        reminderEnabled,
      });
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not save task');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{initialTask ? 'Edit Deadline' : 'Add Academic Deadline'}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Course Code</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. IAT 309W"
              value={courseCode}
              onChangeText={setCourseCode}
              autoCapitalize="characters"
            />

            <Text style={styles.label}>Title</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Research Paper First Draft"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.chipRow}>
              {TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.chip, type === t && styles.chipActive]}
                  onPress={() => setType(t)}
                >
                  <Text style={[styles.chipText, type === t && styles.chipTextActive]}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Due Date (YYYY-MM-DD)</Text>
                <TextInput style={styles.input} value={dateStr} onChangeText={setDateStr} placeholder="2026-12-05" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Due Time (24h HH:MM)</Text>
                <TextInput style={styles.input} value={timeStr} onChangeText={setTimeStr} placeholder="14:30" />
              </View>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Est. Study Hours</Text>
                <TextInput
                  style={styles.input}
                  value={estimatedHours}
                  onChangeText={setEstimatedHours}
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Grade Weight (%)</Text>
                <TextInput
                  style={styles.input}
                  value={weightPercentage}
                  onChangeText={setWeightPercentage}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <Text style={styles.label}>Priority</Text>
            <View style={styles.chipRow}>
              {PRIORITIES.map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[styles.chip, priority === p && styles.chipActive]}
                  onPress={() => setPriority(p)}
                >
                  <Text style={[styles.chipText, priority === p && styles.chipTextActive]}>
                    {p.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Course Tag Color</Text>
            <View style={styles.colorRow}>
              {COLORS.coursePalette.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setColor(c)}
                  style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorDotActive]}
                />
              ))}
            </View>

            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, { height: 70, textAlignVertical: 'top' }]}
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder="Syllabus topics, rubric notes..."
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Enable Submission Reminders (24h & 3h before)</Text>
              <Switch value={reminderEnabled} onValueChange={setReminderEnabled} trackColor={{ true: COLORS.primary }} />
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>{initialTask ? 'Update Deadline' : 'Save Deadline'}</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginBottom: 5,
    marginTop: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 8,
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  colorDotActive: {
    borderWidth: 3,
    borderColor: COLORS.text,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  switchLabel: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
    marginRight: 10,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
