import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
  const { data, unlockProfileWithPin } = useStudentDashboard();
  const [selectedType, setSelectedType] = useState<FilterType>('ALL');
  const [pinOpen, setPinOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  const currentCard = getCurrentCard(data);
  const detailsUnlocked = Boolean(data?.detailsUnlocked);

  const filteredTransactions = useMemo(() => {
    if (!data || !detailsUnlocked) return [];
    return data.transactions.filter(
      (item) => selectedType === 'ALL' || item.type === selectedType,
    );
  }, [data, detailsUnlocked, selectedType]);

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
              <TransactionList transactions={filteredTransactions} />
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
