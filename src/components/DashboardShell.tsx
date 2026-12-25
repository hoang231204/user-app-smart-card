import React, { useState } from 'react';
import {
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';
import { useStudentDashboard } from '../hooks';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { PendingOrder } from '../types';
import { getCardStatusLabel, getCurrentCard, toPhotoDataUri } from '../utils';
import { QrScannerModal } from './QrScannerModal';

type ShellNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface DashboardShellProps {
  title?: string;
  children: React.ReactNode;
}

function getCardStatusBadgeStyle(status?: string | null) {
  switch (status) {
    case 'ACTIVE':
      return { bg: '#DCFCE7', dot: '#16A34A', text: '#15803D' };
    case 'PENDING':
      return { bg: '#FEF3C7', dot: '#D97706', text: '#B45309' };
    case 'SUSPENDED':
    case 'BLOCKED':
    case 'REVOKED':
      return { bg: '#FEE2E2', dot: '#DC2626', text: '#B91C1C' };
    default:
      return { bg: '#F1F5F9', dot: '#64748B', text: '#475569' };
  }
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  title,
  children,
}) => {
  const navigation = useNavigation<ShellNavProp>();
  const { data, loading, error, refreshDashboard, logout } =
    useStudentDashboard();
  const [qrOpen, setQrOpen] = useState(false);

  const handleOrderScanned = (order: PendingOrder) => {
    setQrOpen(false);
    navigation.navigate('Payment', { order });
  };

  const currentCard = getCurrentCard(data);
  const photoUri = toPhotoDataUri(data?.student.photoBase64);
  const statusLabel = getCardStatusLabel(currentCard?.status);
  const statusColors = getCardStatusBadgeStyle(currentCard?.status);

  const initials = (data?.student.name?.trim() || 'S')
    .charAt(0)
    .toUpperCase();

  const handleLogoutPress = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất?', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: logout },
    ]);
  };

  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('HomeTab');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {title ? (
        <View style={styles.subHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={handleBackPress}
            activeOpacity={0.75}
            accessibilityLabel="Quay lại"
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
          </TouchableOpacity>
          <Text style={styles.subHeaderTitle} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.headerSpacer} />
        </View>
      ) : (
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerLeft}
            activeOpacity={0.75}
            onPress={() => navigation.navigate('ProfileTab')}
            accessibilityLabel="Mở hồ sơ sinh viên"
          >
            {photoUri ? (
              <View style={styles.avatarFrame}>
                <Image
                  source={{ uri: photoUri }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              </View>
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}

            <View style={styles.userInfo}>
              <Text style={styles.studentName} numberOfLines={1}>
                {data?.student.name ?? 'Sinh viên'}
              </Text>
              <View style={styles.metaRow}>
                <Text style={styles.studentCode} numberOfLines={1}>
                  {data?.student.code ?? '—'}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: statusColors.bg },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: statusColors.dot },
                    ]}
                  />
                  <Text
                    style={[styles.statusText, { color: statusColors.text }]}
                    numberOfLines={1}
                  >
                    {statusLabel}
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.qrBtn}
              onPress={() => setQrOpen(true)}
              activeOpacity={0.75}
              accessibilityLabel="Quét mã QR đơn hàng"
            >
              <Ionicons name="qr-code-outline" size={20} color={COLORS.blue} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogoutPress}
              activeOpacity={0.75}
              accessibilityLabel="Đăng xuất"
            >
              <Ionicons name="log-out-outline" size={21} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => void refreshDashboard()}
            tintColor={COLORS.blue}
          />
        }
      >
        <View style={styles.container}>
          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={COLORS.error}
              />
              <Text style={styles.errorBannerText} numberOfLines={2}>
                {error}
              </Text>
            </View>
          ) : null}

          <View>{children}</View>
        </View>
      </ScrollView>

      {!title ? (
        <QrScannerModal
          visible={qrOpen}
          onClose={() => setQrOpen(false)}
          onOrderScanned={handleOrderScanned}
        />
      ) : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.pageBackground,
  },
  subHeader: {
    height: 56,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subHeaderTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.navy,
  },
  headerSpacer: {
    width: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarFrame: {
    width: 46,
    height: 46,
    borderRadius: 23,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: COLORS.infoBorder,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.infoBg,
    borderWidth: 1.5,
    borderColor: COLORS.infoBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.blue,
  },
  userInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.navy,
  },
  metaRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  studentCode: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryText,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qrBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.infoBg,
    borderWidth: 1,
    borderColor: COLORS.infoBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 30,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 500,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    marginBottom: 14,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.error,
  },
  pageTitle: {
    fontSize: 24,
    color: COLORS.navy,
    fontWeight: '800',
  },
  bodyWithTitle: {
    marginTop: 16,
  },
});
