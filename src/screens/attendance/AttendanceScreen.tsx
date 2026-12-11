import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { DashboardShell, EmptyState, SurfaceCard } from '../../components';
import { COLORS } from '../../constants';
import { backendService } from '../../services';
import {
  AttendanceCheckInStatus,
  StudentAttendanceRecord,
} from '../../types';
import { notifyApiError } from '../../utils';

type FilterValue = 'ALL' | 'COMPLETED' | AttendanceCheckInStatus;

const FILTERS: { key: FilterValue; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'COMPLETED', label: 'Hoàn thành' },
  { key: 'ON_TIME', label: 'Đúng giờ' },
  { key: 'LATE', label: 'Muộn' },
  { key: 'ABSENT', label: 'Vắng' },
];

export const AttendanceScreen: React.FC = () => {
  const [records, setRecords] = useState<StudentAttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<FilterValue>('ALL');

  const loadAttendances = useCallback(async () => {
    setLoading(true);
    try {
      const list = await backendService.listMyAttendances();
      setRecords(list);
    } catch (err) {
      notifyApiError(err, 'Không tải được lịch sử điểm danh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadAttendances();
    }, [loadAttendances]),
  );

  const stats = useMemo(() => {
    const total = records.length;
    const completed = records.filter((r) => r.completed).length;
    const onTime = records.filter((r) => r.checkInStatus === 'ON_TIME').length;
    const late = records.filter((r) => r.checkInStatus === 'LATE').length;
    const absent = records.filter((r) => r.checkInStatus === 'ABSENT').length;
    return { total, completed, onTime, late, absent };
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (selectedFilter === 'ALL') return records;
    if (selectedFilter === 'COMPLETED') return records.filter((r) => r.completed);
    return records.filter((r) => r.checkInStatus === selectedFilter);
  }, [records, selectedFilter]);

  return (
    <DashboardShell title="Điểm danh">
      <SurfaceCard style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <Text style={styles.summaryTitle}>Thống kê chuyên cần</Text>
          <TouchableOpacity
            onPress={() => void loadAttendances()}
            style={styles.refreshBtn}
            activeOpacity={0.75}
          >
            <Ionicons name="refresh-outline" size={16} color={COLORS.blue} />
            <Text style={styles.refreshText}>Làm mới</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: COLORS.blue }]}>
              {stats.completed}/{stats.total}
            </Text>
            <Text style={styles.statLabel}>Hoàn thành</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: '#16a34a' }]}>
              {stats.onTime}
            </Text>
            <Text style={styles.statLabel}>Đúng giờ</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: '#d97706' }]}>
              {stats.late}
            </Text>
            <Text style={styles.statLabel}>Muộn giờ</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: '#dc2626' }]}>
              {stats.absent}
            </Text>
            <Text style={styles.statLabel}>Vắng</Text>
          </View>
        </View>
      </SurfaceCard>

      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const active = selectedFilter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setSelectedFilter(f.key)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.filterChipText,
                  active && styles.filterChipTextActive,
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.blue} />
        </View>
      ) : filteredRecords.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="Chưa có dữ liệu điểm danh"
          detail="Khi giáo viên thêm bạn vào lớp học và bạn quẹt thẻ điểm danh, kết quả sẽ hiển thị tại đây."
        />
      ) : (
        filteredRecords.map((item) => {
          const inLabel =
            item.checkInStatus === 'ON_TIME'
              ? 'Đúng giờ'
              : item.checkInStatus === 'LATE'
                ? `Muộn ${item.lateMinutes}p`
                : 'Vắng mặt';
          const inColor =
            item.checkInStatus === 'ON_TIME'
              ? '#16a34a'
              : item.checkInStatus === 'LATE'
                ? '#d97706'
                : '#dc2626';

          const outLabel =
            item.checkOutStatus === 'CHECKED_OUT'
              ? 'Đã ra đúng giờ'
              : item.checkOutStatus === 'LEFT_EARLY'
                ? 'Về sớm'
                : 'Chưa ra';
          const outColor =
            item.checkOutStatus === 'CHECKED_OUT'
              ? '#16a34a'
              : item.checkOutStatus === 'LEFT_EARLY'
                ? '#d97706'
                : COLORS.secondaryText;

          return (
            <SurfaceCard key={item.id} style={styles.classCard}>
              <View style={styles.classTopRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.className}>
                    {item.classroom?.name ?? `Lớp #${item.classroomId}`}
                  </Text>
                  {item.classroom ? (
                    <Text style={styles.classMeta}>
                      {item.classroom.room} · {item.classroom.date} ·{' '}
                      {item.classroom.startTime}–{item.classroom.endTime}
                    </Text>
                  ) : null}
                </View>
                <View
                  style={[
                    styles.completedBadge,
                    item.completed
                      ? styles.completedBadgeOk
                      : styles.completedBadgePending,
                  ]}
                >
                  <Ionicons
                    name={
                      item.completed
                        ? 'checkmark-circle'
                        : 'time-outline'
                    }
                    size={13}
                    color={item.completed ? '#15803d' : COLORS.secondaryText}
                  />
                  <Text
                    style={[
                      styles.completedBadgeText,
                      { color: item.completed ? '#15803d' : COLORS.secondaryText },
                    ]}
                  >
                    {item.completed ? 'Hoàn thành' : 'Chưa hoàn thành'}
                  </Text>
                </View>
              </View>

              <View style={styles.checkGrid}>
                <View style={styles.checkBox}>
                  <Text style={styles.checkLabel}>Đầu giờ</Text>
                  <Text style={[styles.checkStatus, { color: inColor }]}>
                    {inLabel}
                  </Text>
                  <Text style={styles.checkTime}>
                    {item.checkInTime ?? '—'}
                  </Text>
                </View>
                <View style={styles.checkDivider} />
                <View style={styles.checkBox}>
                  <Text style={styles.checkLabel}>Cuối giờ</Text>
                  <Text style={[styles.checkStatus, { color: outColor }]}>
                    {outLabel}
                  </Text>
                  <Text style={styles.checkTime}>
                    {item.checkOutTime ?? '—'}
                  </Text>
                </View>
              </View>
            </SurfaceCard>
          );
        })
      )}
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  summaryCard: {
    marginBottom: 14,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  refreshText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.blue,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.pageBackground,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.secondaryText,
    marginTop: 3,
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryText,
  },
  filterChipTextActive: {
    color: COLORS.white,
  },
  loadingWrap: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  classCard: {
    marginBottom: 12,
  },
  classTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  className: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
    marginBottom: 4,
  },
  classMeta: {
    fontSize: 12.5,
    color: COLORS.secondaryText,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  completedBadgeOk: {
    backgroundColor: '#dcfce7',
  },
  completedBadgePending: {
    backgroundColor: '#f1f5f9',
  },
  completedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  checkGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.pageBackground,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  checkBox: {
    flex: 1,
  },
  checkDivider: {
    width: 1,
    height: 36,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },
  checkLabel: {
    fontSize: 11,
    color: COLORS.secondaryText,
    fontWeight: '600',
    marginBottom: 2,
  },
  checkStatus: {
    fontSize: 13,
    fontWeight: '700',
  },
  checkTime: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 2,
  },
});
