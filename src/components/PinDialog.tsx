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
import { ForgotPinDialog } from './ForgotPinDialog';
import { PinCodeInput } from './PinCodeInput';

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
  const [forgotOpen, setForgotOpen] = useState(false);

  useEffect(() => {
    if (visible) {
      setPin('');
      setError('');
    }
  }, [visible]);

  const handleConfirm = () => {
    const trimmed = pin.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setError('Vui lòng nhập đủ 6 chữ số mã PIN.');
      return;
    }
    setError('');
    onSubmit(trimmed);
  };

  return (
    <>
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
            <Text style={styles.subtitle}>Nhập mã PIN gồm 6 chữ số</Text>

            <PinCodeInput
              value={pin}
              onChange={(val) => {
                setPin(val);
                if (error) setError('');
              }}
              disabled={submitting}
              autoFocus
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <TouchableOpacity
              style={styles.forgotLink}
              disabled={submitting}
              onPress={() => {
                onCancel();
                setForgotOpen(true);
              }}
            >
              <Text style={styles.forgotLinkText}>Quên mã PIN?</Text>
            </TouchableOpacity>

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={onCancel}
                disabled={submitting}
              >
                <Text style={styles.cancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.confirmBtn,
                  (submitting || pin.length !== 6) && styles.disabledBtn,
                ]}
                onPress={handleConfirm}
                disabled={submitting || pin.length !== 6}
              >
                <Text style={styles.confirmText}>
                  {submitting ? 'Đang xử lý...' : 'Xác thực'}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <ForgotPinDialog
        visible={forgotOpen}
        onClose={() => setForgotOpen(false)}
      />
    </>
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
    marginBottom: 20,
    fontSize: 13,
    color: COLORS.secondaryText,
    textAlign: 'center',
  },
  error: {
    marginTop: 10,
    fontSize: 12,
    color: COLORS.error,
    textAlign: 'center',
  },
  forgotLink: {
    marginTop: 14,
    alignSelf: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  forgotLinkText: {
    color: COLORS.blue,
    fontSize: 13.5,
    fontWeight: '600',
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
