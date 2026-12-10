import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../constants';

interface PinDialogProps {
  visible: boolean;
  title?: string;
  submitting?: boolean;
  onCancel: () => void;
  onSubmit: (pin: string) => void;
}

export const PinDialog: React.FC<PinDialogProps> = ({
  visible,
  title = 'Xác thực PIN thẻ',
  submitting = false,
  onCancel,
  onSubmit,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setPin('');
      setError('');
    }
  }, [visible]);

  const handleConfirm = () => {
    const trimmed = pin.trim();
    if (trimmed.length < 4 || trimmed.length > 8) {
      setError('Mã PIN phải dài từ 4 đến 8 ký tự.');
      return;
    }
    setError('');
    onSubmit(trimmed);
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
          <Text style={styles.title}>{title}</Text>
          <TextInput
            style={styles.input}
            value={pin}
            onChangeText={setPin}
            placeholder="Mã PIN (4–8 ký tự)"
            placeholderTextColor={COLORS.mutedText}
            secureTextEntry
            keyboardType="number-pad"
            maxLength={8}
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
              <Text style={styles.confirmText}>
                {submitting ? 'Đang xử lý...' : 'Xác thực'}
              </Text>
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
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.navy,
    marginBottom: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.navy,
  },
  error: {
    marginTop: 8,
    fontSize: 12,
    color: COLORS.error,
  },
  actions: {
    marginTop: 18,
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
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  confirmText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
});
