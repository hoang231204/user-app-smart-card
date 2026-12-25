import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';
import { backendService } from '../services';
import { PendingOrder } from '../types';
import { notifyApiError, notifyApiSuccess } from '../utils';

interface QrScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onOrderScanned: (order: PendingOrder) => void;
}

function parseOrderIdFromQr(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed) as {
      type?: string;
      orderId?: number | string;
    };
    if (parsed && parsed.orderId !== undefined) {
      const id = Number(parsed.orderId);
      if (Number.isInteger(id) && id > 0) {
        return id;
      }
    }
  } catch {
    // Not JSON — try plain formats below
  }

  const prefixMatch = /^SMART_CARD_ORDER:(\d+)$/i.exec(trimmed);
  if (prefixMatch) {
    const id = Number(prefixMatch[1]);
    if (Number.isInteger(id) && id > 0) return id;
  }

  if (/^\d+$/.test(trimmed)) {
    const id = Number(trimmed);
    if (Number.isInteger(id) && id > 0) return id;
  }

  return null;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({
  visible,
  onClose,
  onOrderScanned,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [processing, setProcessing] = useState(false);
  const lockRef = useRef(false);

  useEffect(() => {
    if (visible) {
      lockRef.current = false;
      setProcessing(false);
      if (permission && !permission.granted && permission.canAskAgain) {
        void requestPermission();
      }
    }
  }, [visible, permission, requestPermission]);

  const handleBarcodeScanned = async (result: BarcodeScanningResult) => {
    if (lockRef.current) return;
    lockRef.current = true;
    setProcessing(true);

    try {
      const orderId = parseOrderIdFromQr(result.data ?? '');
      if (!orderId) {
        notifyApiError(new Error('Mã QR không hợp lệ. Vui lòng quét mã QR đơn hàng của hệ thống.'));
        setTimeout(() => {
          lockRef.current = false;
          setProcessing(false);
        }, 1500);
        return;
      }

      const order = await backendService.getOrderById(orderId);
      if (order.status !== 'PENDING') {
        notifyApiError(
          new Error(
            order.status === 'PAID'
              ? 'Đơn hàng này đã được thanh toán trước đó.'
              : 'Đơn hàng này không còn ở trạng thái chờ thanh toán.',
          ),
        );
        setTimeout(() => {
          lockRef.current = false;
          setProcessing(false);
        }, 1500);
        return;
      }

      notifyApiSuccess(`Đã quét đơn hàng ${order.orderCode}.`);
      onOrderScanned(order);
    } catch (err) {
      notifyApiError(err, 'Không tìm thấy đơn hàng hoặc đơn hàng không thuộc về bạn.');
      setTimeout(() => {
        lockRef.current = false;
        setProcessing(false);
      }, 1500);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            activeOpacity={0.75}
            accessibilityLabel="Đóng camera quét mã"
          >
            <Ionicons name="close" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Quét mã QR đơn hàng</Text>
          <View style={styles.topSpacer} />
        </View>

        {!permission ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.white} />
          </View>
        ) : !permission.granted ? (
          <View style={styles.centerBox}>
            <Ionicons name="camera-outline" size={54} color="#94A3B8" />
            <Text style={styles.permTitle}>Cần quyền truy cập camera</Text>
            <Text style={styles.permDesc}>
              Vui lòng cấp quyền sử dụng camera để quét mã QR thanh toán đơn hàng.
            </Text>
            <TouchableOpacity
              style={styles.permBtn}
              onPress={() => void requestPermission()}
              activeOpacity={0.85}
            >
              <Text style={styles.permBtnText}>Cấp quyền camera</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.cameraWrap}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={processing ? undefined : (res) => void handleBarcodeScanned(res)}
            />
            <View style={styles.overlay}>
              <View style={styles.scanFrame}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />
              </View>
              <View style={styles.hintPill}>
                {processing ? (
                  <>
                    <ActivityIndicator size="small" color={COLORS.white} />
                    <Text style={styles.hintText}>Đang tải thông tin đơn hàng…</Text>
                  </>
                ) : (
                  <Text style={styles.hintText}>
                    Đưa mã QR đơn hàng vào khung để quét tự động
                  </Text>
                )}
              </View>
            </View>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  topBar: {
    height: 56,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  topSpacer: {
    width: 40,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
  },
  permTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  permDesc: {
    color: '#CBD5E1',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  permBtn: {
    marginTop: 8,
    backgroundColor: COLORS.blue,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  cameraWrap: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    paddingHorizontal: 24,
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: 'transparent',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#38BDF8',
    borderWidth: 4,
  },
  cornerTL: {
    top: -1,
    left: -1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 18,
  },
  cornerTR: {
    top: -1,
    right: -1,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 18,
  },
  cornerBL: {
    bottom: -1,
    left: -1,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 18,
  },
  cornerBR: {
    bottom: -1,
    right: -1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 18,
  },
  hintPill: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  hintText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
  },
});
