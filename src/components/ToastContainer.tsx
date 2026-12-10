import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dismissToast, subscribeToasts, ToastItem } from '../utils/toast';

export const ToastContainer: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const insets = useSafeAreaInsets();

  useEffect(() => subscribeToasts(setItems), []);

  if (items.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { top: Math.max(insets.top + 8, 14) }]}
    >
      <View pointerEvents="box-none" style={styles.stack}>
        {items.map((item) => {
          const isSuccess = item.type === 'success';
          return (
            <View
              key={item.id}
              style={[
                styles.toast,
                isSuccess ? styles.toastSuccess : styles.toastError,
              ]}
            >
              <View
                style={[
                  styles.iconBadge,
                  isSuccess ? styles.iconSuccess : styles.iconError,
                ]}
              >
                <Text style={styles.iconText}>{isSuccess ? '✓' : '!'}</Text>
              </View>
              <View style={styles.body}>
                <Text
                  style={[
                    styles.title,
                    isSuccess ? styles.titleSuccess : styles.titleError,
                  ]}
                >
                  {isSuccess ? 'Thành công' : 'Thất bại'}
                </Text>
                <Text style={styles.message}>{item.message}</Text>
              </View>
              <TouchableOpacity
                onPress={() => dismissToast(item.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Đóng thông báo"
              >
                <Text style={styles.closeText}>×</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 9999,
    alignItems: 'flex-end',
  },
  stack: {
    width: '100%',
    maxWidth: 380,
    gap: 10,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 8,
  },
  toastSuccess: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  toastError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  iconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSuccess: {
    backgroundColor: '#16A34A',
  },
  iconError: {
    backgroundColor: '#DC2626',
  },
  iconText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  body: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  titleSuccess: {
    color: '#16A34A',
  },
  titleError: {
    color: '#DC2626',
  },
  message: {
    marginTop: 2,
    fontSize: 12.5,
    color: '#1E293B',
    lineHeight: 17,
  },
  closeText: {
    fontSize: 20,
    lineHeight: 20,
    color: '#64748B',
    paddingHorizontal: 4,
  },
});
