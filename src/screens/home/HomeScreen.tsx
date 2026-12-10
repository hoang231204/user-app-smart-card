import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import {
  DashboardShell,
  EmptyState,
  SectionTitle,
  StudentCardPreview,
  SurfaceCard,
  TransactionList,
} from '../../components';
import { COLORS } from '../../constants';
import { useStudentDashboard } from '../../hooks';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { formatMoney } from '../../utils';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'HomeTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface QuickTileProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  tintBg: string;
  tintColor: string;
  onPress: () => void;
}

const QuickTile: React.FC<QuickTileProps> = ({
  icon,
  label,
  tintBg,
  tintColor,
  onPress,
}) => (
  <TouchableOpacity
    style={styles.quickTile}
    activeOpacity={0.75}
    onPress={onPress}
  >
    <View style={[styles.quickIconBox, { backgroundColor: tintBg }]}>
      <Ionicons name={icon} size={22} color={tintColor} />
    </View>
    <Text style={styles.quickLabel} numberOfLines={1}>
      {label}
    </Text>
  </TouchableOpacity>
);

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavProp>();
  const { data } = useStudentDashboard();

  const recentTransactions = data?.transactions.slice(0, 3) ?? [];

  return (
    <DashboardShell>
      <StudentCardPreview data={data} />

      <SurfaceCard style={styles.walletCard}>
        <View style={styles.walletHeader}>
          <SectionTitle label="Số dư ví" icon="wallet-outline" />
          <TouchableOpacity
            style={styles.walletAction}
            onPress={() => navigation.navigate('WalletTab')}
            activeOpacity={0.7}
          >
            <Text style={styles.walletActionText}>Xem ví</Text>
            <Ionicons name="chevron-forward" size={15} color={COLORS.blue} />
          </TouchableOpacity>
        </View>

        <View style={styles.walletBody}>
          <View>
            <Text style={styles.balance}>
              {data == null ? '— VND' : formatMoney(data.wallet.balance)}
            </Text>
            <Text style={styles.balanceNote}>
              {data == null ? 'Chưa có dữ liệu ví' : 'Số dư khả dụng'}
            </Text>
          </View>

          {data ? (
            <TouchableOpacity
              style={styles.payNowBtn}
              onPress={() => navigation.navigate('Payment')}
              activeOpacity={0.85}
            >
              <Ionicons name="card-outline" size={16} color={COLORS.white} />
              <Text style={styles.payNowText}>Thanh toán</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </SurfaceCard>

      <View style={styles.sectionHeader}>
        <SectionTitle label="Truy cập nhanh" icon="flash-outline" />
      </View>
      <View style={styles.quickGrid}>
        <QuickTile
          icon="card-outline"
          label="Thẻ của tôi"
          tintBg="#EFF6FF"
          tintColor={COLORS.blue}
          onPress={() => navigation.navigate('CardTab')}
        />
        <QuickTile
          icon="fast-food-outline"
          label="Thanh toán"
          tintBg="#ECFDF5"
          tintColor="#059669"
          onPress={() => navigation.navigate('Payment')}
        />
        <QuickTile
          icon="receipt-outline"
          label="Giao dịch"
          tintBg="#F5F3FF"
          tintColor="#7C3AED"
          onPress={() => navigation.navigate('WalletTab')}
        />
      </View>

      <View style={styles.sectionHeaderRow}>
        <SectionTitle label="Giao dịch gần đây" icon="time-outline" />
        {recentTransactions.length > 0 ? (
          <TouchableOpacity
            onPress={() => navigation.navigate('WalletTab')}
            activeOpacity={0.7}
          >
            <Text style={styles.seeAllText}>Xem tất cả</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.txListWrap}>
        {recentTransactions.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="Chưa có giao dịch"
            detail="Lịch sử nạp ví và thanh toán sẽ hiển thị tại đây."
          />
        ) : (
          <TransactionList transactions={recentTransactions} />
        )}
      </View>
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  walletCard: {
    marginTop: 16,
    padding: 18,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  walletAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  walletActionText: {
    color: COLORS.blue,
    fontWeight: '600',
    fontSize: 13,
  },
  walletBody: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  balance: {
    fontSize: 28,
    color: COLORS.navy,
    fontWeight: '800',
  },
  balanceNote: {
    marginTop: 3,
    fontSize: 12,
    color: COLORS.subtleText,
  },
  payNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.blue,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  payNowText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeader: {
    marginTop: 20,
    marginBottom: 12,
  },
  sectionHeaderRow: {
    marginTop: 22,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.blue,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  quickTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navy,
  },
  txListWrap: {
    marginBottom: 8,
  },
});
