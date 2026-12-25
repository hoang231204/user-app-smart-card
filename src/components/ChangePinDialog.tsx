import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setOldPin('');
      setNewPin('');
      setConfirmNewPin('');
      setError('');
    }
  }, [visible]);

  const trimmedOld = oldPin.trim();
  const trimmedNew = newPin.trim();
  const trimmedConfirm = confirmNewPin.trim();

  const liveError =
    trimmedOld.length === 6 && trimmedNew.length === 6 && trimmedNew === trimmedOld
      ? 'Mã PIN mới phải khác mã PIN hiện tại.'
      : trimmedNew.length === 6 &&
          trimmedConfirm.length === 6 &&
          trimmedConfirm !== trimmedNew
        ? 'Mã PIN nhập lại không khớp với mã PIN mới.'
        : '';

  const displayError = error || liveError;

  const handleConfirm = () => {
    if (
      !/^\d{6}$/.test(trimmedOld) ||
      !/^\d{6}$/.test(trimmedNew) ||
      !/^\d{6}$/.test(trimmedConfirm)
    ) {
      setError('Mã PIN phải gồm đúng 6 chữ số.');
      return;
    }
    if (trimmedNew === trimmedOld) {
      setError('Mã PIN mới phải khác mã PIN hiện tại.');
      return;
    }
    if (trimmedConfirm !== trimmedNew) {
      setError('Mã PIN nhập lại không khớp với mã PIN mới.');
      return;
    }
    setError('');
    onSubmit(trimmedOld, trimmedNew);
  };

  const canSubmit =
    trimmedOld.length === 6 &&
    trimmedNew.length === 6 &&
    trimmedConfirm.length === 6 &&
    trimmedNew !== trimmedOld &&
    trimmedConfirm === trimmedNew &&
    !submitting;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!submitting) onCancel();
      }}
    >
      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => {
            if (!submitting) onCancel();
          }}
        >
          <Pressable style={styles.card} onPress={() => {}}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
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

              <View style={styles.fieldGap}>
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

              <View style={styles.fieldGap}>
                <PinCodeInput
                  label="Nhập lại mã PIN mới"
                  value={confirmNewPin}
                  onChange={(val) => {
                    setConfirmNewPin(val);
                    if (error) setError('');
                  }}
                  disabled={submitting}
                />
              </View>

              {displayError ? <Text style={styles.error}>{displayError}</Text> : null}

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
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  keyboardWrap: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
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
    padding: 20,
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
  },
  fieldGap: {
    marginTop: 14,
  },
  error: {
    marginTop: 12,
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
