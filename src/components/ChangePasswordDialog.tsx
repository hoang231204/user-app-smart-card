import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';

interface ChangePasswordDialogProps {
  visible: boolean;
  submitting?: boolean;
  onCancel: () => void;
  onSubmit: (currentPassword: string, newPassword: string, confirmPassword: string) => void;
}

export const ChangePasswordDialog: React.FC<ChangePasswordDialogProps> = ({
  visible,
  submitting = false,
  onCancel,
  onSubmit,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswords(false);
      setError('');
    }
  }, [visible]);

  const handleConfirm = () => {
    if (submitting) return;
    if (!currentPassword) {
      setError('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      setError('Mật khẩu mới phải dài từ 6 đến 128 ký tự.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Mật khẩu mới phải khác mật khẩu hiện tại.');
      return;
    }
    if (confirmPassword !== newPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setError('');
    onSubmit(currentPassword, newPassword, confirmPassword);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!submitting) onCancel();
      }}
    >
      <Pressable
        style={styles.overlay}
        onPress={() => {
          if (!submitting) onCancel();
        }}
      >
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Đổi mật khẩu đăng nhập</Text>
            <TouchableOpacity
              onPress={() => setShowPasswords((v) => !v)}
              disabled={submitting}
              activeOpacity={0.7}
            >
              <Ionicons
                name={showPasswords ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={COLORS.secondaryText}
              />
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.input}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="Mật khẩu hiện tại (mặc định: 123456)"
            placeholderTextColor={COLORS.mutedText}
            secureTextEntry={!showPasswords}
            autoCapitalize="none"
            editable={!submitting}
          />
          <TextInput
            style={styles.input}
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
            placeholderTextColor={COLORS.mutedText}
            secureTextEntry={!showPasswords}
            autoCapitalize="none"
            editable={!submitting}
          />
          <TextInput
            style={styles.input}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Nhập lại mật khẩu mới"
            placeholderTextColor={COLORS.mutedText}
            secureTextEntry={!showPasswords}
            autoCapitalize="none"
            editable={!submitting}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onCancel}
              disabled={submitting}
            >
              <Text style={styles.cancelText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, submitting && styles.disabledBtn]}
              onPress={handleConfirm}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Text style={styles.confirmText}>Đổi mật khẩu</Text>
              )}
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 42, 67, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.navy,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    color: COLORS.navy,
    backgroundColor: COLORS.white,
    marginBottom: 10,
  },
  error: {
    color: COLORS.error,
    fontSize: 12.5,
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  cancelText: {
    color: COLORS.secondaryText,
    fontWeight: '600',
  },
  confirmBtn: {
    backgroundColor: COLORS.blue,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    minWidth: 112,
    alignItems: 'center',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  confirmText: {
    color: COLORS.white,
    fontWeight: '700',
  },
});
