import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';
import { backendService } from '../services';
import { notifyApiError, notifyApiSuccess } from '../utils';

interface ForgotPinDialogProps {
  visible: boolean;
  onClose: () => void;
}

export const ForgotPinDialog: React.FC<ForgotPinDialogProps> = ({
  visible,
  onClose,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [reason, setReason] = useState('Quên mã PIN thẻ sinh viên');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setPassword('');
      setShowPassword(false);
      setReason('Quên mã PIN thẻ sinh viên');
      setError('');
    }
  }, [visible]);

  const handleSubmit = async () => {
    if (submitting) return;
    if (!password.trim()) {
      setError('Vui lòng nhập mật khẩu đăng nhập hiện tại.');
      return;
    }
    if (reason.trim().length < 3) {
      setError('Vui lòng nhập lý do (tối thiểu 3 ký tự).');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await backendService.createPinResetRequest({
        password,
        reason: reason.trim(),
      });
      onClose();
      notifyApiSuccess(
        'Đã gửi yêu cầu cấp lại mã PIN. Quản trị viên sẽ xem xét và gửi kết quả qua email của bạn.',
      );
    } catch (err) {
      notifyApiError(err, 'Không thể gửi yêu cầu cấp lại mã PIN.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!submitting) onClose();
      }}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => {
            if (!submitting) onClose();
          }}
        >
          <Pressable style={styles.card} onPress={() => {}}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.title}>Yêu cầu cấp lại mã PIN</Text>
              <Text style={styles.subtitle}>
                Nhập mật khẩu đăng nhập để xác minh chính chủ. Quản trị viên sẽ
                duyệt và gửi thông báo qua email sinh viên của bạn.
              </Text>

              <Text style={styles.label}>Mật khẩu đăng nhập hiện tại</Text>
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    if (error) setError('');
                  }}
                  secureTextEntry={!showPassword}
                  editable={!submitting}
                  placeholder="Nhập mật khẩu đăng nhập app"
                  placeholderTextColor={COLORS.subtleText}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeBtn}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={COLORS.secondaryText}
                  />
                </TouchableOpacity>
              </View>

              <Text style={[styles.label, { marginTop: 14 }]}>
                Lý do quên mã PIN
              </Text>
              <TextInput
                style={styles.textarea}
                value={reason}
                onChangeText={(v) => {
                  setReason(v);
                  if (error) setError('');
                }}
                editable={!submitting}
                multiline
                numberOfLines={3}
                maxLength={255}
                placeholder="Nhập lý do yêu cầu cấp lại mã PIN..."
                placeholderTextColor={COLORS.subtleText}
              />

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={onClose}
                  disabled={submitting}
                >
                  <Text style={styles.cancelText}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.confirmBtn,
                    (submitting || !password.trim()) && styles.disabledBtn,
                  ]}
                  onPress={() => void handleSubmit()}
                  disabled={submitting || !password.trim()}
                >
                  <Text style={styles.confirmText}>
                    {submitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '90%',
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 22,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.navy,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 16,
    fontSize: 13,
    color: COLORS.secondaryText,
    textAlign: 'center',
    lineHeight: 19,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.navy,
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.pageBackground,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.navy,
  },
  eyeBtn: {
    padding: 4,
  },
  textarea: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.pageBackground,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.navy,
    minHeight: 74,
    textAlignVertical: 'top',
  },
  error: {
    marginTop: 10,
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.error,
    textAlign: 'center',
  },
  actions: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelText: {
    color: COLORS.secondaryText,
    fontWeight: '600',
    fontSize: 14,
  },
  confirmBtn: {
    backgroundColor: COLORS.blue,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  confirmText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
});
