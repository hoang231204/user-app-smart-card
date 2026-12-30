import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  ChangePinDialog,
  DashboardShell,
  EmptyState,
  PinDialog,
  SectionTitle,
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
  const [showBalance, setShowBalance] = useState(false);
  const [changePinOpen, setChangePinOpen] = useState(false);
  const [changingPin, setChangingPin] = useState(false);
  const promptedFirstPinRef = useRef(false);

  const currentCard = getCurrentCard(data);
  const mustChangePin = Boolean(
    currentCard?.status === 'ACTIVE' && currentCard.mustChangePin,
  );

  // Force first-time PIN change prompt automatically on login when card still has default PIN
  useEffect(() => {
    if (mustChangePin && !promptedFirstPinRef.current) {
      promptedFirstPinRef.current = true;
      setChangePinOpen(true);
    } else if (!mustChangePin) {
      promptedFirstPinRef.current = false;
    }
  }, [mustChangePin]);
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

      <LinearGradient
        colors={[COLORS.cardGradientStart, COLORS.cardGradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.walletHeroCard}
      >
        <View style={styles.walletOrbTopRight} pointerEvents="none" />
        <View style={styles.walletOrbBottomLeft} pointerEvents="none" />

        <View style={styles.walletHeader}>
          <View style={styles.walletTitleRow}>
            <View style={styles.walletIconBox}>
              <Ionicons name="wallet-outline" size={16} color={COLORS.white} />
            </View>
            <Text style={styles.walletTitleText}>Số dư ví</Text>
          </View>
          <TouchableOpacity
            style={styles.walletAction}
            onPress={() => navigation.navigate('WalletTab')}
            activeOpacity={0.75}
          >
            <Text style={styles.walletActionText}>Xem ví</Text>
            <Ionicons name="chevron-forward" size={14} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.walletBody}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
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
            <Text style={styles.balanceNote}>
              {data == null ? 'Chưa có dữ liệu ví' : 'Số dư khả dụng'}
            </Text>
          </View>
        </View>
      </LinearGradient>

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
          icon="bag-handle-outline"
          label="Đơn hàng"
          tintBg="#ECFDF5"
          tintColor="#059669"
          onPress={() => navigation.navigate('OrdersTab')}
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
              Cần xác thực PIN thẻ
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
              Nhập mã PIN thẻ để xem lịch sử giao dịch gần đây.
            </Text>
            {currentCard ? (
              <TouchableOpacity
                style={[styles.payNowBtn, { marginTop: 14 }]}
                onPress={() => {
                  if (mustChangePin) {
                    setChangePinOpen(true);
                  } else {
                    setPinOpen(true);
                  }
                }}
                activeOpacity={0.85}
              >
                <Ionicons
                  name={mustChangePin ? 'key-outline' : 'lock-open-outline'}
                  size={16}
                  color={COLORS.white}
                />
                <Text style={styles.payNowText}>
                  {mustChangePin ? 'Đổi PIN mặc định' : 'Nhập mã PIN'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </SurfaceCard>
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
  walletHeroCard: {
    marginTop: 6,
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
  walletOrbBottomLeft: {
    position: 'absolute',
    bottom: -44,
    left: -24,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  walletAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  walletActionText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 12.5,
  },
  walletBody: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  balance: {
    fontSize: 30,
    color: COLORS.white,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  eyeToggleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceNote: {
    marginTop: 6,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.8)',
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
