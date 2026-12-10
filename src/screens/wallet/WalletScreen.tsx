import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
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

  // VNPay Deposit state
  const [vnpayModalOpen, setVnpayModalOpen] = useState(false);
  const [vnpayAmount, setVnpayAmount] = useState('50000');
  const [vnpayCreating, setVnpayCreating] = useState(false);
  const [pendingTxnRef, setPendingTxnRef] = useState<string | null>(null);

  // UC11 Pagination state
  const [extraTxs, setExtraTxs] = useState<
    NonNullable<typeof data>['transactions']
  >([]);
  const [txPage, setTxPage] = useState(1);
  const [txHasMore, setTxHasMore] = useState(true);
  const [loadingMoreTx, setLoadingMoreTx] = useState(false);

  const currentCard = getCurrentCard(data);
  const detailsUnlocked = Boolean(data?.detailsUnlocked);

  const handleLoadMoreTransactions = async () => {
    if (loadingMoreTx || !detailsUnlocked) return;
    setLoadingMoreTx(true);
    try {
      const nextPage = txPage + 1;
      const res = await backendService.listMyWalletTransactions({
        page: nextPage,
        limit: 20,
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

  const handleStartVnpayDeposit = async () => {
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
      <SurfaceCard>
        <SectionTitle label="Số dư khả dụng" icon="wallet-outline" />
        <Text style={styles.balance}>
          {data == null
            ? '— VND'
            : detailsUnlocked
              ? formatMoney(data.wallet.balance)
              : '•••••• ₫'}
        </Text>
        <Text style={styles.balanceSub}>
          {data == null
            ? 'Chưa kết nối ví'
            : detailsUnlocked
              ? 'VND'
              : 'Vui lòng nhập PIN thẻ để xem số dư & lịch sử'}
        </Text>
      </SurfaceCard>

      {data && !detailsUnlocked && currentCard ? (
        <TouchableOpacity
          style={styles.paymentBtn}
          onPress={() => setPinOpen(true)}
        >
          <Ionicons name="lock-open-outline" size={18} color={COLORS.blue} />
          <Text style={styles.paymentBtnText}>
            Xác thực PIN để xem số dư &amp; lịch sử
          </Text>
        </TouchableOpacity>
      ) : data ? (
        <TouchableOpacity
          style={styles.paymentBtn}
          onPress={() => {
            if (currentCard?.mustChangePin) {
              notifyApiError(
                new Error('Vui lòng đổi mã PIN mặc định (123456) trước khi thanh toán.'),
              );
              return;
            }
            navigation.navigate('Payment');
          }}
        >
          <Ionicons name="card-outline" size={18} color={COLORS.blue} />
          <Text style={styles.paymentBtnText}>Thanh toán</Text>
        </TouchableOpacity>
      ) : null}

      {data ? (
        <TouchableOpacity
          style={styles.vnpayBtn}
          onPress={() => setVnpayModalOpen(true)}
        >
          <Ionicons name="add-circle-outline" size={18} color={COLORS.white} />
          <Text style={styles.vnpayBtnText}>Nạp tiền qua VNPay</Text>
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
          <EmptyState
            icon="lock-closed-outline"
            title="Lịch sử giao dịch đang được bảo vệ"
            detail="Nhập mã PIN thẻ sinh viên (UC06) để xác minh chủ thẻ và xem lịch sử."
          />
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
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  balance: {
    marginTop: 18,
    fontSize: 33,
    color: COLORS.navy,
    fontWeight: '800',
  },
  balanceSub: {
    marginTop: 7,
    color: COLORS.subtleText,
    fontSize: 12,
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
    paddingHorizontal: 18,
    alignSelf: 'center',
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
