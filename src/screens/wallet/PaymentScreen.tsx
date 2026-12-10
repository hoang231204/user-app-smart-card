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
import { MenuItem, PaymentConfirmationResult } from '../../types';
import { formatMoney, getCurrentCard } from '../../utils';

const STEP_TITLES = [
  'Chọn món ăn',
  'Xác nhận đơn hàng',
  'Xác thực PIN & Ký thẻ',
  'Kết quả thanh toán',
];

export const PaymentScreen: React.FC = () => {
  const navigation = useNavigation();
  const { data, refreshDashboard } = useStudentDashboard();

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(0);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [pinError, setPinError] = useState('');
  const [receipt, setReceipt] = useState<PaymentConfirmationResult | null>(
    null,
  );

  const currentCard = getCurrentCard(data);
  const totalAmount = (selectedItem?.price ?? 0) * quantity;

  useEffect(() => {
    let mounted = true;
    const loadMenu = async () => {
      try {
        const items = await backendService.listMenuItems();
        if (!mounted) return;
        setMenuItems(items);
        setSelectedItem(items.length > 0 ? items[0] : null);
        setLoadingMenu(false);
      } catch (err) {
        if (!mounted) return;
        setLoadingMenu(false);
        setError(
          `Không tải được thực đơn từ Backend: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    };
    void loadMenu();
    return () => {
      mounted = false;
    };
  }, []);

  const handleGoToConfirm = () => {
    if (!selectedItem) {
      setError('Vui lòng chọn món ăn.');
      return;
    }
    if (!currentCard) {
      setError('Bạn chưa có thẻ thông minh đang hoạt động.');
      return;
    }
    if (
      data &&
      BigInt(totalAmount) > BigInt(data.wallet.balance)
    ) {
      setError('Số dư ví không đủ để thanh toán.');
      return;
    }
    setError('');
    setStep(1);
  };

  const handleConfirmPayment = async () => {
    if (!currentCard || !selectedItem) return;
    const trimmedPin = pin.trim();
    if (trimmedPin.length < 4 || trimmedPin.length > 8) {
      setPinError('Mã PIN phải dài từ 4 đến 8 ký tự.');
      return;
    }

    setSubmitting(true);
    setPinError('');
    try {
      const result = await backendService.payForMenuItem({
        menuItemId: selectedItem.id,
        quantity,
        cardId: currentCard.id,
        pin: trimmedPin,
      });
      setReceipt(result);
      setSubmitting(false);
      setStep(3);
    } catch (err) {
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

              {loadingMenu ? (
                <ActivityIndicator
                  size="large"
                  color={COLORS.blue}
                  style={styles.loader}
                />
              ) : menuItems.length === 0 ? (
                <Text style={styles.emptyMenuText}>
                  Chưa có món ăn nào trên hệ thống.
                </Text>
              ) : (
                <>
                  <Text style={styles.fieldLabel}>Món ăn căn tin</Text>
                  <View style={styles.menuList}>
                    {menuItems.map((item) => {
                      const isSelected = selectedItem?.id === item.id;
                      return (
                        <TouchableOpacity
                          key={item.id}
                          style={[
                            styles.menuOption,
                            isSelected && styles.menuOptionSelected,
                          ]}
                          onPress={() => setSelectedItem(item)}
                        >
                          <Text
                            style={[
                              styles.menuOptionText,
                              isSelected && styles.menuOptionTextSelected,
                            ]}
                          >
                            {item.name} · {formatMoney(item.price)}
                          </Text>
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

                  <View style={styles.qtyRow}>
                    <Text style={styles.qtyLabel}>Số lượng:</Text>
                    <TouchableOpacity
                      onPress={() =>
                        setQuantity((q) => (q > 1 ? q - 1 : q))
                      }
                      disabled={quantity <= 1}
                    >
                      <Ionicons
                        name="remove-circle-outline"
                        size={26}
                        color={quantity > 1 ? COLORS.navy : COLORS.mutedText}
                      />
                    </TouchableOpacity>
                    <Text style={styles.qtyValue}>{quantity}</Text>
                    <TouchableOpacity
                      onPress={() => setQuantity((q) => q + 1)}
                    >
                      <Ionicons
                        name="add-circle-outline"
                        size={26}
                        color={COLORS.navy}
                      />
                    </TouchableOpacity>
                    <View style={styles.spacer} />
                    <Text style={styles.totalText}>
                      Tổng: {formatMoney(totalAmount)}
                    </Text>
                  </View>
                </>
              )}

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <TouchableOpacity
                style={[styles.primaryBtn, loadingMenu && styles.disabledBtn]}
                onPress={handleGoToConfirm}
                disabled={loadingMenu}
              >
                <Text style={styles.primaryBtnText}>Tiếp tục</Text>
              </TouchableOpacity>
            </View>
          ) : step === 1 ? (
            <View style={styles.section}>
              <Text style={styles.summaryText}>
                Món: {selectedItem?.name ?? ''} × {quantity}
              </Text>
              <Text style={styles.summaryText}>
                Tổng tiền: {formatMoney(totalAmount)}
              </Text>
              <Text style={styles.summaryText}>
                Thẻ: {currentCard?.number ?? 'Chưa có'} ·{' '}
                {currentCard?.status ?? ''}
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
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.navy,
    marginBottom: 14,
  },
  loader: {
    marginVertical: 20,
  },
  emptyMenuText: {
    fontSize: 14,
    color: COLORS.secondaryText,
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
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
  },
  menuOptionSelected: {
    borderColor: COLORS.blue,
    backgroundColor: COLORS.infoBg,
  },
  menuOptionText: {
    fontSize: 14,
    color: COLORS.navy,
    fontWeight: '500',
  },
  menuOptionTextSelected: {
    fontWeight: '700',
    color: COLORS.blue,
  },
  qtyRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  qtyLabel: {
    fontSize: 14,
    color: COLORS.navy,
  },
  qtyValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.navy,
    minWidth: 20,
    textAlign: 'center',
  },
  spacer: {
    flex: 1,
  },
  totalText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.navy,
  },
  errorText: {
    marginTop: 10,
    color: COLORS.error,
    fontSize: 13,
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: COLORS.blue,
    borderRadius: 24,
    paddingVertical: 13,
    alignItems: 'center',
  },
  disabledBtn: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 15,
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
    fontSize: 15,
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
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 6,
  },
  receiptLine: {
    fontSize: 14,
    color: COLORS.navy,
  },
});
