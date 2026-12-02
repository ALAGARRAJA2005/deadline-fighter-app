import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { checkServerHealth, DEFAULT_SERVER_URL, getServerUrl, setServerUrl } from '../services/api';
import { COLORS } from '../theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaved?: (url: string) => void;
}

export const ServerModal: React.FC<Props> = ({ visible, onClose, onSaved }) => {
  const [url, setUrl] = useState(DEFAULT_SERVER_URL);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (visible) {
      getServerUrl().then(setUrl);
      setStatusMsg(null);
    }
  }, [visible]);

  const handleTest = async () => {
    setTesting(true);
    setStatusMsg(null);
    const res = await checkServerHealth(url);
    setTesting(false);
    if (res.ok) {
      setStatusMsg({
        ok: true,
        text: `Connected! MongoDB status: ${res.dbState || 'connected'}`,
      });
    } else {
      setStatusMsg({
        ok: false,
        text: `Failed: ${res.error || 'Server unreachable'}`,
      });
    }
  };

  const handleSave = async () => {
    const saved = await setServerUrl(url || DEFAULT_SERVER_URL);
    onSaved?.(saved);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Backend Server URL</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.helper}>
            Enter your deployed Node/Express URL (e.g. Render free URL https://your-app.onrender.com) or local Wi-Fi PC IP (http://10.224.75.238:5000).
          </Text>

          <TextInput
            style={styles.input}
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="https://your-backend.onrender.com"
          />

          {statusMsg && (
            <View
              style={[
                styles.statusBox,
                { backgroundColor: statusMsg.ok ? COLORS.successSoft : COLORS.dangerSoft },
              ]}
            >
              <Text style={{ color: statusMsg.ok ? COLORS.success : COLORS.danger, fontSize: 13, fontWeight: '600' }}>
                {statusMsg.text}
              </Text>
            </View>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.testBtn} onPress={handleTest} disabled={testing}>
              {testing ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Text style={styles.testText}>Test Connection</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveText}>Save URL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  helper: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 12,
    lineHeight: 18,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 12,
  },
  statusBox: {
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  testBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  testText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
