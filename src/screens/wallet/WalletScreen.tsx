import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  DashboardShell,
  EmptyState,
  PinDialog,
  SectionTitle,
  SurfaceCard,
  TransactionList,
} from '../../components';
import { COLORS } from '../../constants';
import { useStudentDashboard } from '../../hooks';
import { RootStackParamList } from '../../navigation/types';
import { backendService } from '../../services';
import {
  formatMoney,
  getCurrentCard,
  notifyApiError,
  notifyApiSuccess,
} from '../../utils';

type FilterType = 'ALL' | 'TOP_UP' | 'PAYMENT';

const FILTERS: { value: FilterType; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'TOP_UP', label: 'Nạp ví' },
  { value: 'PAYMENT', label: 'Thanh toán' },
];

export const WalletScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data, unlockProfileWithPin, refreshDashboard } = useStudentDashboard();
  const [selectedType, setSelectedType] = useState<FilterType>('ALL');
  const [pinOpen, setPinOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [showBalance, setShowBalance] = useState(false);

  // VNPay Deposit state
  const [vnpayModalOpen, setVnpayModalOpen] = useState(false);
  const [vnpayAmount, setVnpayAmount] = useState('50000');
  const [vnpayCreating, setVnpayCreating] = useState(false);
  const [pendingTxnRef, setPendingTxnRef] = useState<string | null>(null);

  // VietQR + SePay Deposit state
  const [vietqrModalOpen, setVietqrModalOpen] = useState(false);
  const [vietqrAmount, setVietqrAmount] = useState('50000');
  const [vietqrCreating, setVietqrCreating] = useState(false);
  const [activeVietqr, setActiveVietqr] = useState<{
    txnRef: string;
    amount: number;
    transferContent: string;
    bankId: string;
    accountNo: string;
    accountName: string;
    qrUrl: string;
    expiresAt: string;
  } | null>(null);
  const [vietqrSecondsLeft, setVietqrSecondsLeft] = useState(0);

  // UC11 Pagination state
  const [extraTxs, setExtraTxs] = useState<
    NonNullable<typeof data>['transactions']
  >([]);
  const [txPage, setTxPage] = useState(1);
  const [txHasMore, setTxHasMore] = useState(true);
  const [loadingMoreTx, setLoadingMoreTx] = useState(false);

  const currentCard = getCurrentCard(data);
  const detailsUnlocked = Boolean(data?.detailsUnlocked);

  useEffect(() => {
    setExtraTxs([]);
    setTxPage(1);
    setTxHasMore(true);
  }, [selectedType]);

  const handleLoadMoreTransactions = async () => {
    if (loadingMoreTx || !detailsUnlocked) return;
    setLoadingMoreTx(true);
    try {
      const nextPage = txPage + 1;
      const res = await backendService.listMyWalletTransactions({
        page: nextPage,
        limit: 50,
        txType: selectedType === 'ALL' ? undefined : selectedType,
      });
      setExtraTxs((prev) => {
        const seen = new Set(prev.map((t) => t.id));
        const merged = [...prev];
        for (const item of res.items) {
          if (!seen.has(item.id)) merged.push(item);
        }
        return merged;
      });
      setTxPage(res.page);
      setTxHasMore(res.page < res.totalPages);
    } catch (err) {
      notifyApiError(err, 'Không tải thêm được lịch sử giao dịch.');
    } finally {
      setLoadingMoreTx(false);
    }
  };

  useEffect(() => {
    if (!pendingTxnRef) return;
    const timer = setInterval(() => {
      backendService
        .getVnpayDepositStatus(pendingTxnRef)
        .then((res) => {
          if (res.status === 'SUCCESS') {
            setPendingTxnRef(null);
            notifyApiSuccess(
              `Nạp tiền VNPay thành công (${formatMoney(res.amount)})!`,
            );
            void refreshDashboard();
          } else if (res.status === 'FAILED' || res.status === 'EXPIRED') {
            setPendingTxnRef(null);
            notifyApiError(
              new Error(`Giao dịch VNPay ${res.txnRef} ở trạng thái ${res.status}.`),
            );
          }
        })
        .catch(() => undefined);
    }, 4000);
    return () => clearInterval(timer);
  }, [pendingTxnRef, refreshDashboard]);

  useEffect(() => {
    if (!activeVietqr) {
      setVietqrSecondsLeft(0);
      return;
    }

    const updateCountdown = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(activeVietqr.expiresAt).getTime() - Date.now()) / 1000),
      );
      setVietqrSecondsLeft(diff);
    };
    updateCountdown();
    const countdownTimer = setInterval(updateCountdown, 1000);

    const pollTimer = setInterval(() => {
      backendService
        .getVietqrDepositStatus(activeVietqr.txnRef)
        .then((res) => {
          if (res.status === 'SUCCESS') {
            setActiveVietqr(null);
            setVietqrModalOpen(false);
            notifyApiSuccess(
              `Nạp tiền VietQR thành công (+${formatMoney(res.amount)})!`,
            );
            void refreshDashboard();
          } else if (res.status === 'FAILED' || res.status === 'EXPIRED') {
            setActiveVietqr(null);
            notifyApiError(
              new Error(
                `Đơn nạp VietQR ${res.txnRef} đã ${res.status === 'EXPIRED' ? 'hết hạn' : 'thất bại'}.`,
              ),
            );
          }
        })
        .catch(() => undefined);
    }, 3000);

    return () => {
      clearInterval(countdownTimer);
      clearInterval(pollTimer);
    };
  }, [activeVietqr, refreshDashboard]);

  const handleStartVietqrDeposit = async () => {
    if (vietqrCreating) return;
    const parsed = Number.parseInt(vietqrAmount.trim(), 10);
    if (!Number.isInteger(parsed) || parsed < 2000) {
      notifyApiError(new Error('Số tiền nạp VietQR tối thiểu là 2.000 ₫.'));
      return;
    }
    setVietqrCreating(true);
    try {
      const created = await backendService.createVietqrDeposit(parsed);
      setActiveVietqr({
        txnRef: created.txnRef,
        amount: created.amount,
        transferContent: created.transferContent,
        bankId: created.bankId,
        accountNo: created.accountNo,
        accountName: created.accountName,
        qrUrl: created.qrUrl,
        expiresAt: created.expiresAt,
      });
    } catch (err) {
      notifyApiError(err, 'Không tạo được mã VietQR nạp tiền.');
    } finally {
      setVietqrCreating(false);
    }
  };

  const formatCountdown = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleStartVnpayDeposit = async () => {
    if (vnpayCreating) return;
    const parsed = Number.parseInt(vnpayAmount.trim(), 10);
    if (!Number.isInteger(parsed) || parsed < 10000) {
      notifyApiError(new Error('Số tiền nạp VNPay tối thiểu là 10.000 ₫.'));
      return;
    }
    setVnpayCreating(true);
    try {
      const created = await backendService.createVnpayDeposit(parsed);
      setVnpayModalOpen(false);
      setPendingTxnRef(created.txnRef);
      notifyApiSuccess(
        `Đã tạo lệnh nạp ${formatMoney(created.amount)}. Đang mở cổng VNPay...`,
      );
      await Linking.openURL(created.paymentUrl);
    } catch (err) {
      notifyApiError(err, 'Không tạo được liên kết thanh toán VNPay.');
    } finally {
      setVnpayCreating(false);
    }
  };

  const filteredTransactions = useMemo(() => {
    if (!data || !detailsUnlocked) return [];
    const seen = new Set<string>();
    const combined = [...data.transactions, ...extraTxs].filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return selectedType === 'ALL' || item.type === selectedType;
    });
    return combined;
  }, [data, detailsUnlocked, extraTxs, selectedType]);

  const handleUnlock = async (pin: string) => {
    setUnlocking(true);
    try {
      await unlockProfileWithPin(pin);
      setPinOpen(false);
      notifyApiSuccess('Đã xác thực PIN và mở khóa ví.');
    } catch (err) {
      notifyApiError(err, 'Xác thực PIN thất bại.');
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <DashboardShell title="Ví của tôi">
      <LinearGradient
        colors={[COLORS.cardGradientStart, COLORS.cardGradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.walletHeroCard}
      >
        <View style={styles.walletOrbTopRight} pointerEvents="none" />
        <View style={styles.walletTitleRow}>
          <View style={styles.walletIconBox}>
            <Ionicons name="wallet-outline" size={16} color={COLORS.white} />
          </View>
          <Text style={styles.walletTitleText}>Số dư khả dụng</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 }}>
          <Text style={styles.balance}>
            {data == null
              ? '— VND'
              : showBalance
                ? formatMoney(data.wallet.balance)
                : '•••••• ₫'}
          </Text>
          {data != null ? (
            <TouchableOpacity
              onPress={() => setShowBalance((prev) => !prev)}
              activeOpacity={0.7}
              accessibilityLabel={showBalance ? 'Ẩn số dư' : 'Hiện số dư'}
              style={styles.eyeToggleBtn}
            >
              <Ionicons
                name={showBalance ? 'eye-outline' : 'eye-off-outline'}
                size={20}
                color="rgba(255,255,255,0.9)"
              />
            </TouchableOpacity>
          ) : null}
        </View>
        <Text style={styles.balanceSub}>
          {data == null ? 'Chưa kết nối ví' : 'Ví điện tử Smart Student Card'}
        </Text>
      </LinearGradient>

      {data ? (
        <View style={styles.topUpRow}>
          <TouchableOpacity
            style={[styles.vnpayBtn, styles.topUpHalfBtn]}
            onPress={() => setVnpayModalOpen(true)}
          >
            <Ionicons name="card-outline" size={17} color={COLORS.white} />
            <Text style={styles.vnpayBtnText}>Nạp VNPay</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.vietqrBtn, styles.topUpHalfBtn]}
            onPress={() => {
              setActiveVietqr(null);
              setVietqrModalOpen(true);
            }}
          >
            <Ionicons name="qr-code-outline" size={17} color={COLORS.white} />
            <Text style={styles.vnpayBtnText}>Nạp VietQR</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {activeVietqr && !vietqrModalOpen ? (
        <TouchableOpacity
          style={styles.pendingBanner}
          onPress={() => setVietqrModalOpen(true)}
        >
          <Text style={styles.pendingText}>
            Đang chờ chuyển khoản VietQR {activeVietqr.transferContent} (Nhấn để mở lại mã QR)
          </Text>
        </TouchableOpacity>
      ) : null}

      {pendingTxnRef ? (
        <View style={styles.pendingBanner}>
          <Text style={styles.pendingText}>
            Đang chờ VNPay xác nhận giao dịch {pendingTxnRef}...
          </Text>
        </View>
      ) : null}

      <View style={styles.historyWrap}>
        {data == null ? (
          <EmptyState
            icon="receipt-outline"
            title="Chưa có lịch sử giao dịch"
            detail="Giao dịch sẽ xuất hiện khi API ví và tài khoản sinh viên sẵn sàng."
          />
        ) : !detailsUnlocked ? (
          <SurfaceCard style={{ alignItems: 'center', paddingVertical: 20 }}>
            <Ionicons
              name="lock-closed-outline"
              size={30}
              color={COLORS.blue}
            />
            <Text
              style={{
                marginTop: 10,
                fontSize: 15,
                fontWeight: '700',
                color: COLORS.navy,
              }}
            >
              Lịch sử giao dịch đang được bảo vệ
            </Text>
            <Text
              style={{
                marginTop: 6,
                fontSize: 13,
                color: COLORS.secondaryText,
                textAlign: 'center',
                lineHeight: 19,
              }}
            >
              Nhập mã PIN thẻ sinh viên để xem lịch sử giao dịch.
            </Text>
            {currentCard ? (
              <TouchableOpacity
                style={[styles.paymentBtn, { marginTop: 14, width: '100%' }]}
                onPress={() => setPinOpen(true)}
              >
                <Ionicons
                  name="lock-open-outline"
                  size={18}
                  color={COLORS.blue}
                />
                <Text style={styles.paymentBtnText}>Nhập mã PIN</Text>
              </TouchableOpacity>
            ) : null}
          </SurfaceCard>
        ) : (
          <>
            <Text style={styles.filterLabel}>Lọc giao dịch</Text>
            <View style={styles.filterRow}>
              {FILTERS.map((filter) => {
                const active = selectedType === filter.value;
                return (
                  <TouchableOpacity
                    key={filter.value}
                    style={[
                      styles.filterChip,
                      active && styles.filterChipActive,
                    ]}
                    onPress={() => setSelectedType(filter.value)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {filter.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {filteredTransactions.length === 0 ? (
              <EmptyState
                icon="receipt-outline"
                title="Không có giao dịch"
                detail="Hãy chọn bộ lọc khác."
              />
            ) : (
              <>
                <TransactionList transactions={filteredTransactions} />
                {txHasMore && filteredTransactions.length >= 20 ? (
                  <TouchableOpacity
                    style={[styles.paymentBtn, { marginTop: 12 }]}
                    disabled={loadingMoreTx}
                    onPress={() => void handleLoadMoreTransactions()}
                  >
                    <Text style={styles.paymentBtnText}>
                      {loadingMoreTx ? 'Đang tải thêm…' : 'Tải thêm giao dịch'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </>
            )}
          </>
        )}
      </View>

      <PinDialog
        visible={pinOpen}
        submitting={unlocking}
        onCancel={() => setPinOpen(false)}
        onSubmit={(pin) => void handleUnlock(pin)}
      />

      <Modal
        visible={vnpayModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!vnpayCreating) setVnpayModalOpen(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nạp tiền vào ví qua VNPay</Text>
            <Text style={styles.modalLabel}>Số tiền nạp (VNĐ, tối thiểu 10.000 ₫)</Text>
            <TextInput
              style={styles.modalInput}
              value={vnpayAmount}
              onChangeText={setVnpayAmount}
              keyboardType="number-pad"
              placeholder="50000"
              editable={!vnpayCreating}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                disabled={vnpayCreating}
                onPress={() => setVnpayModalOpen(false)}
              >
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                disabled={vnpayCreating}
                onPress={() => void handleStartVnpayDeposit()}
              >
                <Text style={styles.confirmBtnText}>
                  {vnpayCreating ? 'Đang tạo…' : 'Mở cổng VNPay'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={vietqrModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!vietqrCreating) setVietqrModalOpen(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 4 }}
            >
              <Text style={styles.modalTitle}>
                {activeVietqr ? 'Quét mã VietQR để nạp ví' : 'Nạp tiền vào ví qua VietQR'}
              </Text>

              {!activeVietqr ? (
                <>
                  <Text style={styles.modalLabel}>
                    Số tiền nạp (VNĐ, tối thiểu 2.000 ₫)
                  </Text>
                  <TextInput
                    style={styles.modalInput}
                    value={vietqrAmount}
                    onChangeText={setVietqrAmount}
                    keyboardType="number-pad"
                    placeholder="50000"
                    editable={!vietqrCreating}
                  />
                  <View style={styles.quickAmountRow}>
                    {['10000', '20000', '50000', '100000', '200000'].map((amt) => (
                      <TouchableOpacity
                        key={amt}
                        style={[
                          styles.quickAmountChip,
                          vietqrAmount === amt && styles.quickAmountChipActive,
                        ]}
                        onPress={() => setVietqrAmount(amt)}
                      >
                        <Text
                          style={[
                            styles.quickAmountText,
                            vietqrAmount === amt && styles.quickAmountTextActive,
                          ]}
                        >
                          {Number(amt).toLocaleString('vi-VN')}đ
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={styles.cancelBtn}
                      disabled={vietqrCreating}
                      onPress={() => setVietqrModalOpen(false)}
                    >
                      <Text style={styles.cancelBtnText}>Hủy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.vietqrConfirmBtn}
                      disabled={vietqrCreating}
                      onPress={() => void handleStartVietqrDeposit()}
                    >
                      <Text style={styles.confirmBtnText}>
                        {vietqrCreating ? 'Đang tạo QR…' : 'Tạo mã VietQR'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.qrBox}>
                    <Image
                      source={{ uri: activeVietqr.qrUrl }}
                      style={styles.qrImage}
                      resizeMode="contain"
                    />
                  </View>

                  <View style={styles.qrInfoCard}>
                    <View style={styles.qrInfoRow}>
                      <Text style={styles.qrInfoLabel}>Ngân hàng</Text>
                      <Text style={styles.qrInfoValue}>{activeVietqr.bankId}</Text>
                    </View>
                    <View style={styles.qrInfoRow}>
                      <Text style={styles.qrInfoLabel}>Số tài khoản</Text>
                      <Text style={styles.qrInfoValue} selectable>
                        {activeVietqr.accountNo}
                      </Text>
                    </View>
                    <View style={styles.qrInfoRow}>
                      <Text style={styles.qrInfoLabel}>Chủ tài khoản</Text>
                      <Text style={styles.qrInfoValue}>{activeVietqr.accountName}</Text>
                    </View>
                    <View style={styles.qrInfoRow}>
                      <Text style={styles.qrInfoLabel}>Số tiền</Text>
                      <Text style={[styles.qrInfoValue, { color: COLORS.blue }]}>
                        {formatMoney(activeVietqr.amount)}
                      </Text>
                    </View>
                    <View style={[styles.qrInfoRow, { borderBottomWidth: 0 }]}>
                      <Text style={styles.qrInfoLabel}>Nội dung CK</Text>
                      <Text
                        style={[styles.qrInfoValue, { color: '#DC2626' }]}
                        selectable
                      >
                        {activeVietqr.transferContent}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.qrStatusRow}>
                    <ActivityIndicator size="small" color="#059669" />
                    <Text style={styles.qrStatusText}>
                      Đang chờ ngân hàng báo có… ({formatCountdown(vietqrSecondsLeft)})
                    </Text>
                  </View>

                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={styles.cancelBtn}
                      onPress={() => setVietqrModalOpen(false)}
                    >
                      <Text style={styles.cancelBtnText}>Ẩn cửa sổ</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.confirmBtn}
                      onPress={() => setActiveVietqr(null)}
                    >
                      <Text style={styles.confirmBtnText}>Tạo mã khác</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  walletHeroCard: {
    borderRadius: 20,
    padding: 20,
    overflow: 'hidden',
    shadowColor: COLORS.cardGradientStart,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 6,
  },
  walletOrbTopRight: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  walletTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  walletIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletTitleText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  balance: {
    fontSize: 32,
    color: COLORS.white,
    fontWeight: '800',
  },
  eyeToggleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceSub: {
    marginTop: 7,
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12.5,
  },
  topUpRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 10,
  },
  topUpHalfBtn: {
    flex: 1,
    marginTop: 0,
    alignSelf: 'stretch',
  },
  vnpayBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.blue,
    borderRadius: 22,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignSelf: 'center',
  },
  vietqrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#059669',
    borderRadius: 22,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  vietqrConfirmBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#059669',
  },
  quickAmountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  quickAmountChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  quickAmountChipActive: {
    borderColor: '#059669',
    backgroundColor: '#ECFDF5',
  },
  quickAmountText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryText,
  },
  quickAmountTextActive: {
    color: '#047857',
  },
  qrBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 8,
    marginBottom: 12,
  },
  qrImage: {
    width: 240,
    height: 240,
  },
  qrInfoCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  qrInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  qrInfoLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
    fontWeight: '500',
  },
  qrInfoValue: {
    fontSize: 13,
    color: COLORS.navy,
    fontWeight: '700',
    textAlign: 'right',
    flexShrink: 1,
  },
  qrStatusRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  qrStatusText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#047857',
  },
  vnpayBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  pendingBanner: {
    marginTop: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  pendingText: {
    color: '#1E40AF',
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.navy,
    marginBottom: 12,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryText,
    marginBottom: 6,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.navy,
  },
  modalActions: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelBtnText: {
    color: COLORS.secondaryText,
    fontWeight: '600',
  },
  confirmBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: COLORS.blue,
  },
  confirmBtnText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  paymentBtn: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.blue,
    backgroundColor: COLORS.white,
    alignSelf: 'center',
  },
  paymentBtnText: {
    color: COLORS.blue,
    fontWeight: '600',
    fontSize: 13,
  },
  historyWrap: {
    marginTop: 14,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryText,
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  filterChipActive: {
    borderColor: COLORS.blue,
    backgroundColor: COLORS.infoBg,
  },
  filterChipText: {
    fontSize: 13,
    color: COLORS.secondaryText,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: COLORS.blue,
  },
});
