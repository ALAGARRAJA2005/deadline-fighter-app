export const COLORS = {
  primary: '#4338CA',
  primaryDark: '#312E81',
  primaryLight: '#6366F1',
  primarySoft: '#EEF2FF',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  border: '#E2E8F0',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  success: '#059669',
  successSoft: '#ECFDF5',
  coursePalette: ['#4338CA', '#7C3AED', '#DB2777', '#EA580C', '#0D9488', '#0284C7'],
};

export function formatShortDate(dateInput: string | Date): string {
  const d = new Date(dateInput);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  });
}

export function formatTime(dateInput: string | Date): string {
  const d = new Date(dateInput);
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toLocalDateKey(dateInput: string | Date): string {
  const d = new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
