import React from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';
import { useStudentDashboard } from '../hooks';
import { PreviewNotice } from './PreviewNotice';

interface DashboardShellProps {
  title: string;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  title,
  children,
}) => {
  const { data, loading, error, baseUrl, refreshDashboard } =
    useStudentDashboard();

  const statusText = error
    ? `Lỗi kết nối Backend: ${error}`
    : loading && !data
      ? 'Đang tải dữ liệu từ smart-card-BE…'
      : data
        ? `Tài khoản ${data.student.code} · ${baseUrl}`
        : 'Chưa có dữ liệu.';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.appBar}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoLetter}>S</Text>
          </View>
          <Text style={styles.brandTitle}>Smart Student Card</Text>
        </View>
        <TouchableOpacity
          onPress={() => void refreshDashboard()}
          style={styles.refreshBtn}
          accessibilityLabel="Tải lại dữ liệu từ Backend"
        >
          {loading ? (
            <ActivityIndicator size="small" color={COLORS.navy} />
          ) : (
            <Ionicons name="refresh" size={22} color={COLORS.navy} />
          )}
        </TouchableOpacity>
      </View>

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
          <PreviewNotice connected={data !== null} />
          <Text style={styles.pageTitle}>{title}</Text>
          <Text style={styles.statusText}>{statusText}</Text>
          <View style={styles.body}>{children}</View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.pageBackground,
  },
  appBar: {
    height: 56,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.pageBackground,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 16,
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.navy,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 500,
  },
  pageTitle: {
    marginTop: 24,
    fontSize: 28,
    color: COLORS.navy,
    fontWeight: '800',
  },
  statusText: {
    marginTop: 6,
    color: COLORS.mutedText,
    fontSize: 13,
  },
  body: {
    marginTop: 24,
  },
});
