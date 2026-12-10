import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants';
import { useStudentDashboard } from '../../hooks';
import { backendService } from '../../services';
import { PaymentConfirmationResult, PendingOrder } from '../../types';
import {
  formatMoney,
  getCardStatusLabel,
  getCurrentCard,
  notifyApiError,
  notifyApiSuccess,
} from '../../utils';

const STEP_TITLES = [
  'Chọn hoặc tạo đơn hàng',
  'Xác nhận đơn hàng',
  'Xác thực PIN & Ký thẻ',
  'Kết quả thanh toán',
];

export const PaymentScreen: React.FC = () => {
  const navigation = useNavigation();
  const { data, refreshDashboard } = useStudentDashboard();

  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<PendingOrder | null>(null);
  const [createNewOrder, setCreateNewOrder] = useState(false);
  const [amountInput, setAmountInput] = useState('35000');
  const [descInput, setDescInput] = useState('Thanh toán căn tin');
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(0);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [pinError, setPinError] = useState('');
  const [receipt, setReceipt] = useState<PaymentConfirmationResult | null>(
    null,
  );

  const currentCard = getCurrentCard(data);
  const effectiveAmount =
    !createNewOrder && selectedOrder
      ? selectedOrder.totalAmount
      : Number.parseInt(amountInput.trim(), 10) || 0;
  const effectiveSummary =
    !createNewOrder && selectedOrder
      ? `${selectedOrder.orderCode}${selectedOrder.description ? ` · ${selectedOrder.description}` : ''}`
      : descInput.trim() || 'Đơn hàng thanh toán mới';

  useEffect(() => {
    let mounted = true;
    const loadOrders = async () => {
      try {
        const orders = await backendService.listPendingOrders();
        if (!mounted) return;
        setPendingOrders(orders);
        setSelectedOrder(orders.length > 0 ? orders[0] : null);
        setCreateNewOrder(orders.length === 0);
        setLoadingOrders(false);
      } catch (err) {
        if (!mounted) return;
        setLoadingOrders(false);
        setCreateNewOrder(true);
        notifyApiError(err, 'Không tải được đơn hàng chờ thanh toán.');
      }
    };
    void loadOrders();
    return () => {
      mounted = false;
    };
  }, []);

  const handleGoToConfirm = () => {
    if (!createNewOrder && !selectedOrder) {
      setError('Vui lòng chọn đơn hàng chờ thanh toán.');
      return;
    }
    if (!Number.isInteger(effectiveAmount) || effectiveAmount <= 0) {
      setError('Số tiền thanh toán phải là số nguyên dương.');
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
    if (data && BigInt(effectiveAmount) > BigInt(data.wallet.balance)) {
      setError('Số dư ví không đủ để thanh toán.');
      return;
    }
    setError('');
    setStep(1);
  };

  const handleConfirmPayment = async () => {
    if (!currentCard) return;
    const trimmedPin = pin.trim();
    if (trimmedPin.length < 4 || trimmedPin.length > 8) {
      setPinError('Mã PIN phải dài từ 4 đến 8 ký tự.');
      return;
    }

    setSubmitting(true);
    setPinError('');
    try {
      const result =
        !createNewOrder && selectedOrder
          ? await backendService.payExistingOrder({
              orderId: selectedOrder.id,
              cardId: currentCard.id,
              pin: trimmedPin,
            })
          : await backendService.createAndPayOrder({
              amount: effectiveAmount,
              description: descInput.trim(),
              cardId: currentCard.id,
              pin: trimmedPin,
            });
      notifyApiSuccess(
        `Thanh toán thành công đơn ${result.orderCode} (${formatMoney(result.amount)}).`,
      );
      setReceipt(result);
      setSubmitting(false);
      setStep(3);
    } catch (err) {
      notifyApiError(err, 'Thanh toán thất bại.');
      setSubmitting(false);
      setPinError(
        `Thanh toán thất bại: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const handleDone = async () => {
    await refreshDashboard();
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              KẾT NỐI THẬT · Đơn hàng, challenge 116B, ký ECDSA P-256 trên thẻ
              ảo và trừ tiền ví đều đi qua smart-card-BE.
            </Text>
          </View>

          <Text style={styles.stepTitle}>{STEP_TITLES[step]}</Text>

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
              ) : (
                <>
                  {pendingOrders.length > 0 ? (
                    <View style={styles.modeRow}>
                      <TouchableOpacity
                        style={[
                          styles.modeTab,
                          !createNewOrder && styles.modeTabActive,
                        ]}
                        onPress={() => {
                          setCreateNewOrder(false);
                          setError('');
                        }}
                      >
                        <Text
                          style={[
                            styles.modeTabText,
                            !createNewOrder && styles.modeTabTextActive,
                          ]}
                        >
                          Đơn chờ ({pendingOrders.length})
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.modeTab,
                          createNewOrder && styles.modeTabActive,
                        ]}
                        onPress={() => {
                          setCreateNewOrder(true);
                          setError('');
                        }}
                      >
                        <Text
                          style={[
                            styles.modeTabText,
                            createNewOrder && styles.modeTabTextActive,
                          ]}
                        >
                          Tạo đơn mới
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  {!createNewOrder && pendingOrders.length > 0 ? (
                    <>
                      <Text style={styles.fieldLabel}>
                        Chọn đơn hàng chờ thanh toán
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
                              onPress={() => setSelectedOrder(order)}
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
                    </>
                  ) : (
                    <>
                      <Text style={styles.fieldLabel}>
                        Số tiền thanh toán (VND)
                      </Text>
                      <TextInput
                        style={styles.textInput}
                        value={amountInput}
                        onChangeText={setAmountInput}
                        keyboardType="number-pad"
                        placeholder="35000"
                        placeholderTextColor={COLORS.mutedText}
                      />
                      <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
                        Nội dung đơn hàng
                      </Text>
                      <TextInput
                        style={styles.textInput}
                        value={descInput}
                        onChangeText={setDescInput}
                        maxLength={120}
                        placeholder="Cơm trưa căn tin…"
                        placeholderTextColor={COLORS.mutedText}
                      />
                    </>
                  )}
                </>
              )}

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <TouchableOpacity
                style={[styles.primaryBtn, loadingOrders && styles.disabledBtn]}
                onPress={handleGoToConfirm}
                disabled={loadingOrders}
              >
                <Text style={styles.primaryBtnText}>Tiếp tục</Text>
              </TouchableOpacity>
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
                Nhập mã PIN thẻ (4–8 ký tự). smart-card-BE sẽ xác thực PIN, gửi
                challenge 116B cho thẻ ký ECDSA P-256 và trừ tiền ví.
              </Text>
              <TextInput
                style={styles.pinInput}
                value={pin}
                onChangeText={setPin}
                placeholder="Mã PIN thẻ"
                placeholderTextColor={COLORS.mutedText}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={8}
                editable={!submitting}
              />
              {pinError ? (
                <Text style={styles.errorText}>{pinError}</Text>
              ) : null}
              <TouchableOpacity
                style={[styles.primaryBtn, submitting && styles.disabledBtn]}
                onPress={() => void handleConfirmPayment()}
                disabled={submitting}
              >
                <Text style={styles.primaryBtnText}>
                  {submitting
                    ? 'Đang ký thẻ & thanh toán...'
                    : 'Xác nhận thanh toán'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.section}>
              <Ionicons
                name="checkmark-circle-outline"
                size={52}
                color={COLORS.success}
                style={styles.centerIcon}
              />
              <Text style={styles.successTitle}>Thanh toán thành công!</Text>
              {receipt ? (
                <View style={styles.receiptBox}>
                  <Text style={styles.receiptLine}>
                    Mã đơn: {receipt.orderCode}
                  </Text>
                  <Text style={styles.receiptLine}>
                    Mã giao dịch: {receipt.txCode}
                  </Text>
                  <Text style={styles.receiptLine}>
                    Số tiền: {formatMoney(receipt.amount)}
                  </Text>
                  <Text style={styles.receiptLine}>
                    Số dư sau GD: {formatMoney(receipt.balanceAfter)}
                  </Text>
                  <Text style={styles.receiptLine}>
                    Counter thẻ: {receipt.cardCounter} · {receipt.verifyStatus}
                  </Text>
                </View>
              ) : null}
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => void handleDone()}
              >
                <Text style={styles.primaryBtnText}>Về ví</Text>
              </TouchableOpacity>
            </View>
          )}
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
  scrollContent: {
    padding: 20,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 520,
  },
  banner: {
    padding: 15,
    backgroundColor: COLORS.paymentBannerBg,
    borderRadius: 12,
  },
  bannerText: {
    color: COLORS.paymentBannerText,
    fontWeight: '700',
    fontSize: 13,
    lineHeight: 19,
  },
  stepTitle: {
    marginTop: 20,
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.navy,
  },
  section: {
    marginTop: 18,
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
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
  },
  modeTabActive: {
    borderColor: COLORS.blue,
    backgroundColor: '#EFF6FF',
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.secondaryText,
  },
  modeTabTextActive: {
    color: COLORS.blue,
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
  textInput: {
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
  successTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.navy,
    textAlign: 'center',
    marginBottom: 12,
  },
  receiptBox: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  receiptLine: {
    fontSize: 14,
    color: COLORS.navy,
  },
});
