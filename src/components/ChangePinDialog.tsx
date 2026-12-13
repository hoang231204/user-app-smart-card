import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../constants';
import { PinCodeInput } from './PinCodeInput';

interface ChangePinDialogProps {
  visible: boolean;
  submitting?: boolean;
  onCancel: () => void;
  onSubmit: (oldPin: string, newPin: string) => void;
}

export const ChangePinDialog: React.FC<ChangePinDialogProps> = ({
  visible,
  submitting = false,
  onCancel,
  onSubmit,
}) => {
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setOldPin('');
      setNewPin('');
      setError('');
    }
  }, [visible]);

  const handleConfirm = () => {
    const trimmedOld = oldPin.trim();
    const trimmedNew = newPin.trim();
    if (!/^\d{6}$/.test(trimmedOld) || !/^\d{6}$/.test(trimmedNew)) {
      setError('Mã PIN phải gồm đúng 6 chữ số.');
      return;
    }
    setError('');
    onSubmit(trimmedOld, trimmedNew);
  };

  const canSubmit = oldPin.length === 6 && newPin.length === 6 && !submitting;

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
          <Text style={styles.title}>Đổi mã PIN thẻ</Text>
          <Text style={styles.subtitle}>Nhập đúng 6 chữ số cho mỗi mã PIN</Text>

          <PinCodeInput
            label="Mã PIN hiện tại"
            value={oldPin}
            onChange={(val) => {
              setOldPin(val);
              if (error) setError('');
            }}
            disabled={submitting}
            autoFocus
          />

          <View style={styles.secondField}>
            <PinCodeInput
              label="Mã PIN mới"
              value={newPin}
              onChange={(val) => {
                setNewPin(val);
                if (error) setError('');
              }}
              disabled={submitting}
            />
          </View>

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
              style={[styles.confirmBtn, !canSubmit && styles.disabledBtn]}
              onPress={handleConfirm}
              disabled={!canSubmit}
            >
              <Text style={styles.confirmText}>
                {submitting ? 'Đang đổi...' : 'Đổi PIN'}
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
    maxWidth: 380,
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
    marginBottom: 18,
    fontSize: 13,
    color: COLORS.secondaryText,
    textAlign: 'center',
  },
  secondField: {
    marginTop: 16,
  },
  error: {
    marginTop: 10,
    fontSize: 12,
    color: COLORS.error,
    textAlign: 'center',
  },
  actions: {
    marginTop: 22,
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
