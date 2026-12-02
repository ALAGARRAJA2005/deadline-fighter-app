import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getServerUrl, login, loginDemo, register } from '../services/api';
import { ServerModal } from '../components/ServerModal';
import { UserProfile } from '../types';
import { COLORS } from '../theme';

interface Props {
  onAuthenticated: (user: UserProfile) => void;
}

export const AuthScreen: React.FC<Props> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [serverUrl, setServerUrlState] = useState('');
  const [serverModalOpen, setServerModalOpen] = useState(false);

  useEffect(() => {
    getServerUrl().then(setServerUrlState);
  }, []);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Required', 'Please enter email and password.');
      return;
    }
    if (mode === 'register' && !name.trim()) {
      Alert.alert('Required', 'Please enter your name.');
      return;
    }

    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await login(email.trim(), password)
          : await register(name.trim(), email.trim(), password, true);
      onAuthenticated(res.user);
    } catch (err: any) {
      Alert.alert('Authentication Failed', err?.message || 'Check your credentials and server URL.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setLoading(true);
    try {
      const res = await loginDemo();
      onAuthenticated(res.user);
    } catch (err: any) {
      Alert.alert(
        'Cannot Reach Backend',
        `${err?.message || 'Connection error'}\n\nTap "Server URL" below to point to your deployed Render URL or PC Wi-Fi IP.`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: COLORS.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={styles.logoCircle}>
            <Ionicons name="calendar-clear" size={32} color="#FFFFFF" />
          </View>
          <Text style={styles.brand}>DeadlineFighter</Text>
          <Text style={styles.subtitle}>Academic Deadline Conflict Detector & Smart Study Scheduler</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tab, mode === 'login' && styles.tabActive]}
              onPress={() => setMode('login')}
            >
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, mode === 'register' && styles.tabActive]}
              onPress={() => setMode('register')}
            >
              <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>Create Account</Text>
            </TouchableOpacity>
          </View>

          {mode === 'register' && (
            <TextInput
              style={styles.input}
              placeholder="Full Name"
              value={name}
              onChangeText={setName}
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="Email address"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <TextInput
            style={styles.input}
            placeholder="Password (min 6 chars)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmit} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText}>{mode === 'login' ? 'Sign In' : 'Sign Up & Start'}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.demoBtn} onPress={handleDemo} disabled={loading}>
            <Ionicons name="flash" size={18} color={COLORS.primary} />
            <Text style={styles.demoBtnText}>1-Tap Demo Student Login</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.serverPill} onPress={() => setServerModalOpen(true)}>
          <Ionicons name="server-outline" size={16} color={COLORS.primary} />
          <Text style={styles.serverText} numberOfLines={1}>
            Server URL: {serverUrl || 'Configure'}
          </Text>
          <Text style={styles.serverChange}>Change</Text>
        </TouchableOpacity>

        <ServerModal
          visible={serverModalOpen}
          onClose={() => setServerModalOpen(false)}
          onSaved={(u) => setServerUrlState(u)}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoCircle: {
    width: 66,
    height: 66,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    elevation: 4,
  },
  brand: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    elevation: 2,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: COLORS.card,
    elevation: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tabTextActive: {
    color: COLORS.primary,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    marginBottom: 12,
    color: COLORS.text,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
  },
  demoBtnText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  serverPill: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  serverText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  serverChange: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
