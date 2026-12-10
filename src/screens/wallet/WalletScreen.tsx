import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import {
  DashboardShell,
  EmptyState,
  SectionTitle,
  SurfaceCard,
  TransactionList,
} from '../../components';
import { COLORS } from '../../constants';
import { useStudentDashboard } from '../../hooks';
import { RootStackParamList } from '../../navigation/types';
import { formatMoney } from '../../utils';

type FilterType = 'ALL' | 'TOP_UP' | 'PAYMENT';

const FILTERS: { value: FilterType; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'TOP_UP', label: 'Nạp ví' },
  { value: 'PAYMENT', label: 'Thanh toán' },
];

export const WalletScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data } = useStudentDashboard();
  const [selectedType, setSelectedType] = useState<FilterType>('ALL');

  const filteredTransactions = useMemo(() => {
    if (!data) return [];
    return data.transactions.filter(
      (item) => selectedType === 'ALL' || item.type === selectedType,
    );
  }, [data, selectedType]);

  return (
    <DashboardShell title="Ví của tôi">
      <SurfaceCard>
        <SectionTitle label="Số dư khả dụng" icon="wallet-outline" />
        <Text style={styles.balance}>
          {data == null ? '— VND' : formatMoney(data.wallet.balance)}
        </Text>
        <Text style={styles.balanceSub}>
          {data == null ? 'Chưa kết nối ví' : 'VND · Đồng bộ từ Backend'}
        </Text>
      </SurfaceCard>

      {data ? (
        <TouchableOpacity
          style={styles.paymentBtn}
          onPress={() => navigation.navigate('Payment')}
        >
          <Ionicons name="card-outline" size={18} color={COLORS.blue} />
          <Text style={styles.paymentBtnText}>Thanh toán căn tin</Text>
        </TouchableOpacity>
      ) : null}

      <View style={styles.historyWrap}>
        {data == null ? (
          <EmptyState
            icon="receipt-outline"
            title="Chưa có lịch sử giao dịch"
            detail="Giao dịch sẽ xuất hiện khi API ví và tài khoản sinh viên sẵn sàng."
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
