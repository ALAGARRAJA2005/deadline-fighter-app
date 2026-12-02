import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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

const TYPES: Array<{ key: TaskType; label: string }> = [
  { key: 'assignment', label: 'Assignment' },
  { key: 'exam', label: 'Exam' },
  { key: 'presentation', label: 'Presentation' },
  { key: 'submission', label: 'Submission' },
  { key: 'project', label: 'Project' },
];

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high', 'critical'];

const QUICK_DATES = [
  { label: 'Today', offset: 0 },
  { label: 'Tomorrow', offset: 1 },
  { label: '+3 Days', offset: 3 },
  { label: '+1 Week', offset: 7 },
];

export const TaskModal: React.FC<Props> = ({ visible, initialTask, onClose, onSubmit }) => {
  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [type, setType] = useState<TaskType>('assignment');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('17:00');
  const [estimatedHours, setEstimatedHours] = useState('3');
  const [weightPercentage, setWeightPercentage] = useState('15');
  const [priority, setPriority] = useState<TaskPriority>('high');
  const [color, setColor] = useState(COLORS.coursePalette[0]);
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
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

  const applyQuickDate = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    setDateStr(toLocalDateKey(d));
  };

  const handleSave = async () => {
    setErrorMsg(null);
    if (!courseCode.trim()) {
      setErrorMsg('Course Code is required (e.g. CS 301 or IAT 309W).');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('Deadline Title is required (e.g. Midterm Exam or Lab Report).');
      return;
    }

    const parsedDate = new Date(`${dateStr.trim()}T${timeStr.trim()}:00`);
    if (isNaN(parsedDate.getTime())) {
      setErrorMsg('Invalid Date or Time. Use YYYY-MM-DD (e.g. 2026-12-05) and 24h HH:MM (e.g. 14:30).');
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
      setErrorMsg(err?.message || 'Could not save deadline. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{initialTask ? 'Edit Deadline' : 'New Academic Deadline'}</Text>
              <Text style={styles.subtitle}>Required fields are marked with *</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {errorMsg && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            <Text style={styles.label}>
              Course Code <Text style={styles.req}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. CS 301 or IAT 309W"
              placeholderTextColor={COLORS.textMuted}
              value={courseCode}
              onChangeText={setCourseCode}
              autoCapitalize="characters"
            />

            <Text style={styles.label}>
              Deadline Title <Text style={styles.req}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Research Paper First Draft"
              placeholderTextColor={COLORS.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.chipRow}>
              {TYPES.map((t) => (
                <TouchableOpacity
                  key={t.key}
                  style={[styles.chip, type === t.key && styles.chipActive]}
                  onPress={() => setType(t.key)}
                >
                  <Text style={[styles.chipText, type === t.key && styles.chipTextActive]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Quick Date Select</Text>
            <View style={styles.chipRow}>
              {QUICK_DATES.map((q) => (
                <TouchableOpacity
                  key={q.label}
                  style={styles.quickChip}
                  onPress={() => applyQuickDate(q.offset)}
                >
                  <Text style={styles.quickChipText}>{q.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>
                  Due Date (YYYY-MM-DD) <Text style={styles.req}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={dateStr}
                  onChangeText={setDateStr}
                  placeholder="2026-12-05"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>
                  Due Time (24h HH:MM) <Text style={styles.req}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={timeStr}
                  onChangeText={setTimeStr}
                  placeholder="14:30"
                  placeholderTextColor={COLORS.textMuted}
                />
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
                  placeholder="3"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Grade Weight (%)</Text>
                <TextInput
                  style={styles.input}
                  value={weightPercentage}
                  onChangeText={setWeightPercentage}
                  keyboardType="numeric"
                  placeholder="15"
                />
              </View>
            </View>

            <Text style={styles.label}>Priority Level</Text>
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

            <Text style={styles.label}>Course Accent Color</Text>
            <View style={styles.colorRow}>
              {COLORS.coursePalette.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setColor(c)}
                  style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorDotActive]}
                >
                  {color === c && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Notes (Optional)</Text>
            <TextInput
              style={[styles.input, { height: 68, textAlignVertical: 'top', paddingTop: 10 }]}
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder="Chapters to study, submission link, team details..."
              placeholderTextColor={COLORS.textMuted}
            />

            <View style={styles.switchRow}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Text style={styles.switchLabel}>Submission Reminders</Text>
                <Text style={styles.switchSub}>Notify 24h & configured lead time before due date</Text>
              </View>
              <Switch
                value={reminderEnabled}
                onValueChange={setReminderEnabled}
                trackColor={{ false: COLORS.border, true: COLORS.primary }}
              />
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>
                  {initialTask ? 'Save Changes' : 'Add Deadline'}
                </Text>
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
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 10,
    maxHeight: '92%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.danger,
    fontWeight: '600',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 5,
    marginTop: 8,
  },
  req: {
    color: COLORS.danger,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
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
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  quickChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 8,
  },
  colorDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorDotActive: {
    borderWidth: 2,
    borderColor: COLORS.text,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 12,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  switchSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 10,
    elevation: 2,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
