import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import {
  DashboardShell,
  EmptyState,
  QuickAction,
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

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavProp>();
  const { data } = useStudentDashboard();

  return (
    <DashboardShell title="Trang chủ">
      <Text style={styles.greeting}>Xin chào,</Text>
      <Text style={styles.studentName}>
        {data?.student.name ?? 'Bạn chưa đăng nhập'}
      </Text>
      {data ? (
        <Text style={styles.studentMeta}>
          {data.student.code} · {data.student.className}
        </Text>
      ) : null}

      <View style={styles.cardPreviewWrap}>
        <StudentCardPreview data={data} />
      </View>

      <SurfaceCard style={styles.walletCard}>
        <SectionTitle label="Số dư ví" icon="wallet-outline" />
        <Text style={styles.balance}>
          {data == null ? '— VND' : formatMoney(data.wallet.balance)}
        </Text>
        <Text style={styles.balanceNote}>
          {data == null ? 'Chưa có dữ liệu ví' : 'Số dư khả dụng'}
        </Text>
        <TouchableOpacity
          style={styles.linkBtn}
          onPress={() => navigation.navigate('WalletTab')}
        >
          <Ionicons name="arrow-forward" size={16} color={COLORS.blue} />
          <Text style={styles.linkBtnText}>Xem ví</Text>
        </TouchableOpacity>
      </SurfaceCard>

      <View style={styles.sectionHeader}>
        <SectionTitle label="Truy cập nhanh" icon="flash-outline" />
      </View>
      <View style={styles.quickActionsRow}>
        <QuickAction
          icon="card-outline"
          label="Thẻ của tôi"
          onPress={() => navigation.navigate('CardTab')}
        />
        <QuickAction
          icon="receipt-outline"
          label="Giao dịch"
          onPress={() => navigation.navigate('WalletTab')}
        />
      </View>

      {data ? (
        <TouchableOpacity
          style={styles.paymentOutlineBtn}
          onPress={() => navigation.navigate('Payment')}
        >
          <Ionicons name="receipt-outline" size={18} color={COLORS.blue} />
          <Text style={styles.paymentOutlineText}>
            Thanh toán căn tin
          </Text>
        </TouchableOpacity>
      ) : null}

      <View style={styles.sectionHeader}>
        <SectionTitle label="Giao dịch gần đây" icon="time-outline" />
      </View>
      <View style={styles.txListWrap}>
        {data == null ? (
          <EmptyState
            icon="receipt-outline"
            title="Chưa có giao dịch"
            detail="Lịch sử sẽ được hiển thị sau khi bạn đăng nhập."
          />
        ) : (
          <TransactionList transactions={data.transactions.slice(0, 3)} />
        )}
      </View>
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  greeting: {
    fontSize: 16,
    color: COLORS.greetingText,
  },
  studentName: {
    marginTop: 5,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.navy,
  },
  studentMeta: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.greetingText,
  },
  cardPreviewWrap: {
    marginTop: 25,
  },
  walletCard: {
    marginTop: 18,
  },
  balance: {
    marginTop: 15,
    fontSize: 29,
    color: COLORS.navy,
    fontWeight: '800',
  },
  balanceNote: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.subtleText,
  },
  linkBtn: {
    marginTop: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  linkBtnText: {
    color: COLORS.blue,
    fontWeight: '700',
    fontSize: 14,
  },
  sectionHeader: {
    marginTop: 20,
    marginBottom: 12,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  paymentOutlineBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.blue,
    backgroundColor: COLORS.white,
    alignSelf: 'flex-start',
  },
  paymentOutlineText: {
    color: COLORS.blue,
    fontWeight: '600',
    fontSize: 13,
  },
  txListWrap: {
    marginBottom: 8,
  },
});
