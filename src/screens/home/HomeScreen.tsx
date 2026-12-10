import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import {
  ChangePinDialog,
  DashboardShell,
  EmptyState,
  PinDialog,
  SectionTitle,
  StudentCardPreview,
  SurfaceCard,
  TransactionList,
} from '../../components';
import { COLORS } from '../../constants';
import { useStudentDashboard } from '../../hooks';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import {
  formatMoney,
  getCurrentCard,
  notifyApiError,
  notifyApiSuccess,
} from '../../utils';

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
  const { data, unlockProfileWithPin, changeCurrentCardPin } =
    useStudentDashboard();
  const [pinOpen, setPinOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [changePinOpen, setChangePinOpen] = useState(false);
  const [changingPin, setChangingPin] = useState(false);

  const currentCard = getCurrentCard(data);
  const mustChangePin = Boolean(
    currentCard?.status === 'ACTIVE' && currentCard.mustChangePin,
  );
  const detailsUnlocked = Boolean(data?.detailsUnlocked);
  const recentTransactions = detailsUnlocked
    ? (data?.transactions.slice(0, 3) ?? [])
    : [];

  const handleUnlock = async (pin: string) => {
    setUnlocking(true);
    try {
      await unlockProfileWithPin(pin);
      setPinOpen(false);
      notifyApiSuccess('Đã xác thực PIN và mở khóa số dư & lịch sử.');
    } catch (err) {
      notifyApiError(err, 'Xác thực PIN thất bại.');
    } finally {
      setUnlocking(false);
    }
  };

  const handleForceChangePin = async (oldPin: string, newPin: string) => {
    setChangingPin(true);
    try {
      await changeCurrentCardPin(oldPin, newPin);
      setChangePinOpen(false);
      notifyApiSuccess('Đổi mã PIN mặc định thành công!');
    } catch (err) {
      notifyApiError(err, 'Đổi mã PIN thất bại.');
    } finally {
      setChangingPin(false);
    }
  };

  const handleGoPayment = () => {
    if (mustChangePin) {
      notifyApiError(
        new Error('Vui lòng đổi mã PIN mặc định (123456) trước khi thanh toán.'),
      );
      setChangePinOpen(true);
      return;
    }
    navigation.navigate('Payment');
  };

  return (
    <DashboardShell>
      {mustChangePin ? (
        <View style={styles.mustChangeBanner}>
          <Ionicons name="warning-outline" size={20} color="#B45309" />
          <View style={styles.mustChangeBody}>
            <Text style={styles.mustChangeTitle}>
              Cần đổi mã PIN mặc định lần đầu
            </Text>
            <Text style={styles.mustChangeDesc}>
              Thẻ của bạn đang dùng PIN mặc định (123456). Vui lòng đổi PIN mới
              để kích hoạt thanh toán.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.mustChangeBtn}
            onPress={() => setChangePinOpen(true)}
          >
            <Text style={styles.mustChangeBtnText}>Đổi PIN</Text>
          </TouchableOpacity>
        </View>
      ) : null}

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
              {data == null
                ? '— VND'
                : detailsUnlocked
                  ? formatMoney(data.wallet.balance)
                  : '•••••• ₫'}
            </Text>
            <Text style={styles.balanceNote}>
              {data == null
                ? 'Chưa có dữ liệu ví'
                : detailsUnlocked
                  ? 'Số dư khả dụng'
                  : 'Xác thực PIN để xem số dư'}
            </Text>
          </View>

          {data && !detailsUnlocked && currentCard ? (
            <TouchableOpacity
              style={styles.payNowBtn}
              onPress={() => setPinOpen(true)}
              activeOpacity={0.85}
            >
              <Ionicons
                name="lock-open-outline"
                size={16}
                color={COLORS.white}
              />
              <Text style={styles.payNowText}>Mở khóa PIN</Text>
            </TouchableOpacity>
          ) : data ? (
            <TouchableOpacity
              style={styles.payNowBtn}
              onPress={handleGoPayment}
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
          onPress={handleGoPayment}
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
        {data && !detailsUnlocked ? (
          <EmptyState
            icon="lock-closed-outline"
            title="Cần xác thực PIN thẻ"
            detail="Nhập mã PIN thẻ để xem số dư khả dụng và lịch sử giao dịch chi tiết."
          />
        ) : recentTransactions.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="Chưa có giao dịch"
            detail="Lịch sử nạp ví và thanh toán sẽ hiển thị tại đây."
          />
        ) : (
          <TransactionList transactions={recentTransactions} />
        )}
      </View>

      <PinDialog
        visible={pinOpen}
        submitting={unlocking}
        onCancel={() => setPinOpen(false)}
        onSubmit={(pin) => void handleUnlock(pin)}
      />
      <ChangePinDialog
        visible={changePinOpen}
        submitting={changingPin}
        onCancel={() => setChangePinOpen(false)}
        onSubmit={(oldPin, newPin) => void handleForceChangePin(oldPin, newPin)}
      />
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  mustChangeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  mustChangeBody: {
    flex: 1,
  },
  mustChangeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
  },
  mustChangeDesc: {
    marginTop: 2,
    fontSize: 11.5,
    color: '#B45309',
    lineHeight: 16,
  },
  mustChangeBtn: {
    backgroundColor: '#D97706',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  mustChangeBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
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
