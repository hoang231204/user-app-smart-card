import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../../constants';
import { useAuth } from '../../contexts';
import { notifyApiError, notifyApiSuccess } from '../../utils';

export const LoginScreen: React.FC = () => {
  const { login, baseUrl } = useAuth();
  const [username, setUsername] = useState('sv001');
  const [password, setPassword] = useState('123456');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await login(username, password);
      notifyApiSuccess(`Đăng nhập thành công (${username.trim()}).`);
    } catch (err) {
      notifyApiError(err, 'Đăng nhập thất bại.');
      setError(`Đăng nhập thất bại: ${err instanceof Error ? err.message : String(err)}`);
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.center}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarLetter}>S</Text>
          </View>

          <Text style={styles.title}>Smart Student Card</Text>
          <Text style={styles.subtitle}>Đăng nhập JWT vào {baseUrl}</Text>

          <View style={styles.form}>
            <Text style={styles.inputLabel}>Tên đăng nhập (ví dụ: sv001)</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              editable={!submitting}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="sv001"
              placeholderTextColor={COLORS.mutedText}
            />

            <Text style={[styles.inputLabel, styles.secondLabel]}>Mật khẩu</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              editable={!submitting}
              secureTextEntry
              placeholder="••••••"
              placeholderTextColor={COLORS.mutedText}
              onSubmitEditing={() => void handleSubmit()}
              returnKeyType="done"
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <TouchableOpacity
              style={[styles.button, submitting && styles.buttonDisabled]}
              onPress={() => void handleSubmit()}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.buttonText}>Đăng nhập</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.pageBackground,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 30,
    color: COLORS.white,
    fontWeight: '700',
  },
  title: {
    marginTop: 20,
    fontSize: 26,
    color: COLORS.navy,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 12,
    color: COLORS.secondaryText,
    textAlign: 'center',
  },
  form: {
    width: '100%',
    marginTop: 20,
  },
  inputLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginBottom: 6,
    fontWeight: '600',
  },
  secondLabel: {
    marginTop: 12,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.navy,
  },
  errorText: {
    marginTop: 10,
    color: COLORS.error,
    fontSize: 12,
  },
  button: {
    marginTop: 18,
    width: '100%',
    backgroundColor: COLORS.blue,
    borderRadius: 24,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
});
