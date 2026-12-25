import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { PinCodeInput } from '../../components';
import { COLORS } from '../../constants';
import { useStudentDashboard } from '../../hooks';
import { RootStackParamList } from '../../navigation/types';
import { backendService } from '../../services';
import { PaymentConfirmationResult, PendingOrder } from '../../types';
import {
  formatMoney,
  getCardStatusLabel,
  getCurrentCard,
  getFriendlyErrorMessage,
  notifyApiError,
  notifyApiSuccess,
} from '../../utils';

const STEP_TITLES = [
  'Chọn đơn hàng',
  'Xác nhận đơn hàng',
  'Xác thực PIN & Ký thẻ',
  'Kết quả thanh toán',
];

export const PaymentScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Payment'>>();
  const initialOrder = route.params?.order ?? null;
  const { data, refreshDashboard } = useStudentDashboard();

  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>(
    initialOrder ? [initialOrder] : [],
  );
  const [selectedOrder, setSelectedOrder] = useState<PendingOrder | null>(
    initialOrder,
  );
  const [loadingOrders, setLoadingOrders] = useState(!initialOrder);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(initialOrder ? 1 : 0);
  const [pin, setPin] = useState('');
  const [activePaymentId, setActivePaymentId] = useState<string | null>(null);
  const [confirmIdempotencyKey, setConfirmIdempotencyKey] = useState(() =>
    initialOrder
      ? `pay-${initialOrder.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      : '',
  );
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [error, setError] = useState('');
  const [pinError, setPinError] = useState('');
  const [receipt, setReceipt] = useState<PaymentConfirmationResult | null>(
    null,
  );

  const currentCard = getCurrentCard(data);
  const effectiveAmount = selectedOrder?.totalAmount ?? 0;
  const effectiveSummary = selectedOrder
    ? `${selectedOrder.orderCode}${selectedOrder.description ? ` · ${selectedOrder.description}` : ''}`
    : '';

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    setError('');
    try {
      const orders = await backendService.listPendingOrders();
      setPendingOrders(orders);
      setSelectedOrder((prev) => {
        if (prev && orders.some((o) => o.id === prev.id)) {
          return orders.find((o) => o.id === prev.id) ?? orders[0] ?? null;
        }
        return orders.length > 0 ? orders[0] : null;
      });
    } catch (err) {
      notifyApiError(err, 'Không tải được đơn hàng chờ thanh toán.');
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (!initialOrder) {
      void loadOrders();
    }
  }, [initialOrder, loadOrders]);

  const handleGoToConfirm = () => {
    if (!selectedOrder) {
      setError('Vui lòng chọn đơn hàng chờ thanh toán.');
      return;
    }
    if (!currentCard) {
      setError('Bạn chưa có thẻ thông minh đang hoạt động.');
      return;
    }
    if (currentCard.status !== 'ACTIVE') {
      setError(
        `Thẻ đang ở trạng thái ${getCardStatusLabel(currentCard.status)}, không thể thanh toán.`,
      );
      return;
    }
    if (currentCard.mustChangePin) {
      setError('Vui lòng đổi mã PIN mặc định (123456) trước khi thanh toán.');
      return;
    }
    if (
      data?.detailsUnlocked &&
      BigInt(Math.trunc(effectiveAmount)) >
        BigInt(String(data.wallet.balance ?? '0').split('.')[0] || '0')
    ) {
      setError('Số dư ví không đủ để thanh toán.');
      return;
    }
    setActivePaymentId(null);
    setConfirmIdempotencyKey(
      `pay-${selectedOrder?.id ?? 0}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    );
    setError('');
    setStep(1);
  };

  const handleConfirmPayment = async () => {
    if (submitting || !currentCard || !selectedOrder) return;
    if (currentCard.status !== 'ACTIVE') {
      setPinError(
        `Thẻ đang ở trạng thái ${getCardStatusLabel(currentCard.status)}, không thể thanh toán.`,
      );
      return;
    }
    if (currentCard.mustChangePin) {
      setPinError('Vui lòng đổi mã PIN mặc định (123456) trước khi thanh toán.');
      return;
    }
    const trimmedPin = pin.trim();
    if (!/^\d{6}$/.test(trimmedPin)) {
      setPinError('Vui lòng nhập đủ 6 chữ số mã PIN.');
      return;
    }

    setSubmitting(true);
    setPinError('');
    try {
      let paymentId = activePaymentId;
      if (!paymentId) {
        const ch = await backendService.initiateOrderPayment({
          orderId: selectedOrder.id,
          cardId: currentCard.id,
        });
        paymentId = ch.paymentId;
        setActivePaymentId(paymentId);
      }

      const stableKey =
        confirmIdempotencyKey ||
        `pay-${selectedOrder.id}-${paymentId}`;
      if (!confirmIdempotencyKey) {
        setConfirmIdempotencyKey(stableKey);
      }

      const result = await backendService.confirmOrderPayment({
        paymentId,
        pin: trimmedPin,
        idempotencyKey: stableKey,
      });
      notifyApiSuccess(
        `Thanh toán thành công đơn ${result.orderCode} (${formatMoney(result.amount)}).`,
      );
      setReceipt(result);
      setStep(3);
    } catch (err) {
      const errCode =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (errCode === 'CHALLENGE_EXPIRED' || errCode === 'CHALLENGE_ALREADY_USED') {
        setActivePaymentId(null);
      }
      const friendlyMsg = getFriendlyErrorMessage(
        err,
        'Thanh toán thất bại. Vui lòng thử lại.',
      );
      notifyApiError(err, 'Thanh toán thất bại. Vui lòng thử lại.');
      setPinError(friendlyMsg);
    } finally {
      setPin('');
      setSubmitting(false);
    }
  };

  const handleCheckPaymentStatus = async () => {
    if (!activePaymentId || checkingStatus) return;
    setCheckingStatus(true);
    try {
      const st = await backendService.getPaymentStatus(activePaymentId);
      if (st.status === 'COMPLETED' && st.transaction) {
        const result: PaymentConfirmationResult = {
          txCode: st.transaction.txCode,
          orderCode: st.orderCode,
          amount: st.amount,
          balanceAfter: st.transaction.balanceAfter,
          cardCounter: st.transaction.cardCounter ?? 0,
          verifyStatus: st.transaction.verifyStatus,
        };
        notifyApiSuccess(
          `Giao dịch ${result.orderCode} đã hoàn tất (${result.verifyStatus}).`,
        );
        setReceipt(result);
        setStep(3);
      } else {
        notifyApiSuccess(`Trạng thái giao dịch hiện tại: ${st.status}.`);
      }
    } catch (err) {
      notifyApiError(err, 'Không tra cứu được trạng thái giao dịch.');
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleSafeBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('MainTabs', { screen: 'HomeTab' });
    }
  };

  const handleDone = async () => {
    await refreshDashboard();
    handleSafeBack();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handleSafeBack}
          activeOpacity={0.75}
          accessibilityLabel="Quay lại"
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Thanh toán</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          step === 0 ? (
            <RefreshControl
              refreshing={loadingOrders}
              onRefresh={() => void loadOrders()}
              tintColor={COLORS.blue}
            />
          ) : undefined
        }
      >
        <View style={styles.container}>


          <View style={styles.formCard}>
            {step === 0 ? (
              <View style={styles.section}>
                <Text style={styles.balanceText}>
                  Số dư ví:{' '}
                  {data ? formatMoney(data.wallet.balance) : '— VND'}
                </Text>

                {loadingOrders ? (
                  <ActivityIndicator
                    size="large"
                    color={COLORS.blue}
                    style={styles.loader}
                  />
                ) : pendingOrders.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <View style={styles.emptyIconBox}>
                      <Ionicons
                        name="receipt-outline"
                        size={26}
                        color={COLORS.emptyIcon}
                      />
                    </View>
                    <Text style={styles.emptyTitle}>
                      Chưa có đơn hàng chờ thanh toán
                    </Text>
                    <Text style={styles.emptyDetail}>
                      Đơn hàng được tạo từ quản trị viên sẽ hiển thị tại đây để
                      bạn chọn và thanh toán.
                    </Text>
                    <TouchableOpacity
                      style={styles.reloadBtn}
                      onPress={() => void loadOrders()}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="refresh" size={16} color={COLORS.blue} />
                      <Text style={styles.reloadBtnText}>Tải lại đơn hàng</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    <Text style={styles.fieldLabel}>
                      Chọn đơn hàng chờ thanh toán ({pendingOrders.length})
                    </Text>
                    <View style={styles.menuList}>
                      {pendingOrders.map((order) => {
                        const isSelected = selectedOrder?.id === order.id;
                        return (
                          <TouchableOpacity
                            key={order.id}
                            style={[
                              styles.menuOption,
                              isSelected && styles.menuOptionSelected,
                            ]}
                            onPress={() => {
                              setSelectedOrder(order);
                              setError('');
                            }}
                          >
                            <View style={styles.orderMetaCol}>
                              <Text
                                style={[
                                  styles.menuOptionText,
                                  isSelected && styles.menuOptionTextSelected,
                                ]}
                              >
                                {order.orderCode} ·{' '}
                                {formatMoney(order.totalAmount)}
                              </Text>
                              {order.description ? (
                                <Text style={styles.orderDesc}>
                                  {order.description}
                                </Text>
                              ) : null}
                            </View>
                            {isSelected ? (
                              <Ionicons
                                name="checkmark-circle"
                                size={20}
                                color={COLORS.blue}
                              />
                            ) : null}
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {error ? <Text style={styles.errorText}>{error}</Text> : null}

                    <TouchableOpacity
                      style={[
                        styles.primaryBtn,
                        !selectedOrder && styles.disabledBtn,
                      ]}
                      onPress={handleGoToConfirm}
                      disabled={!selectedOrder}
                    >
                      <Text style={styles.primaryBtnText}>Tiếp tục</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            ) : step === 1 ? (
              <View style={styles.section}>
                <Text style={styles.summaryText}>
                  Đơn hàng: {effectiveSummary}
                </Text>
                <Text style={styles.summaryText}>
                  Tổng tiền: {formatMoney(effectiveAmount)}
                </Text>
                <Text style={styles.summaryText}>
                  Thẻ: {currentCard?.number ?? 'Chưa có'} ·{' '}
                  {getCardStatusLabel(currentCard?.status)}
                </Text>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => setStep(2)}
                >
                  <Text style={styles.primaryBtnText}>
                    Nhập mã PIN để ký thanh toán
                  </Text>
                </TouchableOpacity>
              </View>
            ) : step === 2 ? (
              <View style={styles.section}>
                <Ionicons
                  name="shield-outline"
                  size={52}
                  color={COLORS.blue}
                  style={styles.centerIcon}
                />
                <Text style={styles.pinInstruction}>
                  Nhập mã PIN thẻ gồm 6 chữ số để xác thực và hoàn tất thanh
                  toán.
                </Text>
                <PinCodeInput
                  value={pin}
                  onChange={(val) => {
                    setPin(val);
                    if (pinError) setPinError('');
                  }}
                  disabled={submitting}
                  autoFocus
                />
                {pinError ? (
                  <Text style={styles.errorText}>{pinError}</Text>
                ) : null}
                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    (submitting || pin.length !== 6) && styles.disabledBtn,
                  ]}
                  onPress={() => void handleConfirmPayment()}
                  disabled={submitting || pin.length !== 6}
                >
                  <Text style={styles.primaryBtnText}>
                    {submitting
                      ? 'Đang ký thẻ & thanh toán...'
                      : 'Xác nhận thanh toán'}
                  </Text>
                </TouchableOpacity>
                {activePaymentId ? (
                  <TouchableOpacity
                    style={styles.statusCheckBtn}
                    onPress={() => void handleCheckPaymentStatus()}
                    disabled={checkingStatus || submitting}
                  >
                    <Text style={styles.statusCheckBtnText}>
                      {checkingStatus
                        ? 'Đang kiểm tra trạng thái...'
                        : 'Kiểm tra kết quả giao dịch (khi mất mạng / timeout)'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : (
              <View style={styles.section}>
                <View style={styles.successBadge}>
                  <Ionicons
                    name="checkmark-circle"
                    size={48}
                    color={COLORS.success}
                  />
                </View>
                <Text style={styles.successTitle}>Thanh toán thành công!</Text>
                {receipt ? (
                  <>
                    <Text style={styles.successAmount}>
                      {formatMoney(receipt.amount)}
                    </Text>
                    <View style={styles.receiptBox}>
                      <View style={[styles.receiptRow, styles.receiptRowBorder]}>
                        <Text style={styles.receiptLabel}>Mã đơn</Text>
                        <Text style={styles.receiptValue} selectable>
                          {receipt.orderCode}
                        </Text>
                      </View>
                      <View style={[styles.receiptRow, styles.receiptRowBorder]}>
                        <Text style={styles.receiptLabel}>Mã giao dịch</Text>
                        <Text
                          style={[styles.receiptValue, styles.receiptCodeValue]}
                          selectable
                        >
                          {receipt.txCode}
                        </Text>
                      </View>
                      <View style={[styles.receiptRow, styles.receiptRowBorder]}>
                        <Text style={styles.receiptLabel}>Số tiền</Text>
                        <Text style={styles.receiptValue}>
                          {formatMoney(receipt.amount)}
                        </Text>
                      </View>
                      <View style={styles.receiptRow}>
                        <Text style={styles.receiptLabel}>Số dư sau GD</Text>
                        <Text style={[styles.receiptValue, styles.receiptBalance]}>
                          {formatMoney(receipt.balanceAfter)}
                        </Text>
                      </View>
                    </View>
                  </>
                ) : null}
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => void handleDone()}
                  activeOpacity={0.85}
                >
                  <Text style={styles.primaryBtnText}>Về ví</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.pageBackground,
  },
  statusCheckBtn: {
    marginTop: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
  },
  statusCheckBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.blue,
  },
  header: {
    height: 56,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.navy,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 520,
  },
  stepHeader: {
    marginBottom: 16,
  },
  stepBadge: {
    alignSelf: 'flex-start',
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
    backgroundColor: COLORS.infoBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.navy,
  },
  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  section: {
    marginTop: 0,
  },
  balanceText: {
    fontSize: 14,
    color: COLORS.navy,
    fontWeight: '600',
    marginBottom: 14,
  },
  loader: {
    marginVertical: 24,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  emptyIconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.iconBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    marginTop: 14,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
    textAlign: 'center',
  },
  emptyDetail: {
    marginTop: 6,
    fontSize: 13,
    color: COLORS.emptyDetail,
    lineHeight: 19,
    textAlign: 'center',
  },
  reloadBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.blue,
    backgroundColor: COLORS.white,
  },
  reloadBtnText: {
    color: COLORS.blue,
    fontSize: 13,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryText,
    marginBottom: 8,
  },
  menuList: {
    gap: 8,
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  menuOptionSelected: {
    borderColor: COLORS.blue,
    backgroundColor: '#EFF6FF',
  },
  orderMetaCol: {
    flex: 1,
    paddingRight: 8,
  },
  menuOptionText: {
    fontSize: 14,
    color: COLORS.navy,
    fontWeight: '600',
  },
  menuOptionTextSelected: {
    color: COLORS.blue,
    fontWeight: '700',
  },
  orderDesc: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  errorText: {
    marginTop: 10,
    color: '#DC2626',
    fontSize: 13,
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: COLORS.blue,
    borderRadius: 22,
    paddingVertical: 13,
    alignItems: 'center',
  },
  disabledBtn: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  summaryText: {
    fontSize: 15,
    color: COLORS.navy,
    marginBottom: 6,
  },
  centerIcon: {
    alignSelf: 'center',
    marginBottom: 12,
  },
  pinInstruction: {
    fontSize: 13,
    color: COLORS.secondaryText,
    lineHeight: 19,
    marginBottom: 14,
  },
  pinInput: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.navy,
  },
  successBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navy,
    textAlign: 'center',
  },
  successAmount: {
    marginTop: 6,
    marginBottom: 18,
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.success,
    textAlign: 'center',
  },
  receiptBox: {
    backgroundColor: COLORS.pageBackground,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  receiptRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  receiptLabel: {
    fontSize: 13,
    color: COLORS.secondaryText,
    minWidth: 96,
  },
  receiptValue: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
    textAlign: 'right',
  },
  receiptCodeValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  receiptBalance: {
    color: COLORS.blue,
  },
});
