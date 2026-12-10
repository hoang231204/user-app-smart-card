import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import {
  CompositeNavigationProp,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import {
  ChangePinDialog,
  DashboardShell,
  EmptyState,
  SurfaceCard,
} from '../../components';
import { COLORS } from '../../constants';
import { useStudentDashboard } from '../../hooks';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { backendService } from '../../services';
import { PendingOrder } from '../../types';
import {
  formatDate,
  formatMoney,
  getCurrentCard,
  notifyApiError,
  notifyApiSuccess,
} from '../../utils';

type OrdersNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'OrdersTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const OrdersScreen: React.FC = () => {
  const navigation = useNavigation<OrdersNavProp>();
  const { data, changeCurrentCardPin } = useStudentDashboard();

  const [orders, setOrders] = useState<PendingOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [changePinOpen, setChangePinOpen] = useState(false);
  const [changingPin, setChangingPin] = useState(false);

  const currentCard = getCurrentCard(data);
  const mustChangePin = Boolean(
    currentCard?.status === 'ACTIVE' && currentCard.mustChangePin,
  );

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const list = await backendService.listPendingOrders();
      setOrders(list);
    } catch (err) {
      notifyApiError(err, 'Không tải được danh sách đơn hàng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadOrders();
    }, [loadOrders]),
  );

  const handlePayOrder = (order: PendingOrder) => {
    if (mustChangePin) {
      notifyApiError(
        new Error('Vui lòng đổi mã PIN mặc định (123456) trước khi thanh toán.'),
      );
      setChangePinOpen(true);
      return;
    }
    navigation.navigate('Payment', { order });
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
    <DashboardShell title="Đơn hàng">
      <View style={styles.topRow}>
        <Text style={styles.subtitle}>
          Đơn hàng chưa thanh toán ({orders.length})
        </Text>
        <TouchableOpacity
          style={styles.refreshChip}
          onPress={() => void loadOrders()}
          disabled={loading}
          activeOpacity={0.75}
        >
          <Ionicons name="refresh" size={14} color={COLORS.blue} />
          <Text style={styles.refreshChipText}>Tải lại</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={COLORS.blue} />
          <Text style={styles.loaderText}>Đang tải đơn hàng...</Text>
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="bag-handle-outline"
            title="Chưa có đơn hàng chờ thanh toán"
            detail="Các đơn hàng chưa thanh toán được tạo từ quản trị viên sẽ hiển thị tại đây."
          />
        </View>
      ) : (
        <View style={styles.list}>
          {orders.map((order) => (
            <SurfaceCard key={order.id} style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <View style={styles.orderCodeRow}>
                  <Ionicons
                    name="receipt-outline"
                    size={16}
                    color={COLORS.blue}
                  />
                  <Text style={styles.orderCode}>{order.orderCode}</Text>
                </View>
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingBadgeText}>Chờ thanh toán</Text>
                </View>
              </View>

              {order.description ? (
                <Text style={styles.orderDesc}>{order.description}</Text>
              ) : null}

              <Text style={styles.orderDate}>
                Ngày tạo: {formatDate(order.createdAt)}
              </Text>

              <View style={styles.orderFooter}>
                <View>
                  <Text style={styles.amountLabel}>Tổng tiền</Text>
                  <Text style={styles.amountValue}>
                    {formatMoney(order.totalAmount)}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.payBtn}
                  onPress={() => handlePayOrder(order)}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name="card-outline"
                    size={16}
                    color={COLORS.white}
                  />
                  <Text style={styles.payBtnText}>Thanh toán</Text>
                </TouchableOpacity>
              </View>
            </SurfaceCard>
          ))}
        </View>
      )}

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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.secondaryText,
  },
  refreshChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.infoBg,
  },
  refreshChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
  },
  loaderWrap: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loaderText: {
    fontSize: 13,
    color: COLORS.secondaryText,
  },
  emptyWrap: {
    marginTop: 6,
  },
  list: {
    gap: 12,
  },
  orderCard: {
    padding: 16,
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  orderCode: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  pendingBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pendingBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  orderDesc: {
    marginTop: 8,
    fontSize: 13,
    color: COLORS.navy,
    lineHeight: 18,
  },
  orderDate: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.mutedText,
  },
  orderFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  amountLabel: {
    fontSize: 11,
    color: COLORS.secondaryText,
  },
  amountValue: {
    marginTop: 2,
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.navy,
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.blue,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  payBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
