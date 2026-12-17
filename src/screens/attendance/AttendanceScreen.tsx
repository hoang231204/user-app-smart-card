import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { notifyApiError, notifyApiSuccess } from '../../utils';

type FilterValue = 'ALL' | 'COMPLETED' | AttendanceCheckInStatus;

const FILTERS: { key: FilterValue; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'COMPLETED', label: 'Hoàn thành' },
  { key: 'ON_TIME', label: 'Đúng giờ' },
  { key: 'LATE', label: 'Muộn' },
  { key: 'EXCUSED', label: 'Nghỉ phép' },
  { key: 'ABSENT', label: 'Vắng' },
];

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatIsoToVi(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function parseHHmmToMinutes(hhmm?: string): number {
  if (!hhmm) return NaN;
  const parts = hhmm.trim().split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isInteger(h) || !Number.isInteger(m)) return NaN;
  return h * 60 + m;
}

function formatMinutesToHHmm(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getTimeWindowBlockReason(
  item: StudentAttendanceRecord,
  phase: 'CHECK_IN' | 'CHECK_OUT',
): string | null {
  const cls = item.classroom;
  if (!cls || cls.enforceTimeWindow === false) return null;

  const now = new Date();
  const todayIso = toLocalIsoDate(now);
  if (cls.date && todayIso !== cls.date) {
    return `Chỉ điểm danh được vào ngày học ${formatIsoToVi(cls.date)}`;
  }

  const startMin = parseHHmmToMinutes(cls.startTime);
  const endMin = parseHHmmToMinutes(cls.endTime);
  if (Number.isNaN(startMin) || Number.isNaN(endMin)) return null;

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const checkInEarly = cls.checkInEarlyMinutes ?? 15;
  const checkOutEarly = cls.checkOutEarlyMinutes ?? 45;
  const checkOutLate = cls.checkOutLateMinutes ?? 15;

  const earliestCheckIn = Math.max(0, startMin - checkInEarly);
  const checkOutStart = Math.max(startMin, endMin - checkOutEarly);
  const checkOutEnd = Math.min(23 * 60 + 59, endMin + checkOutLate);

  if (phase === 'CHECK_IN') {
    if (nowMin < earliestCheckIn) {
      return `Điểm danh đầu giờ mở từ ${formatMinutesToHHmm(earliestCheckIn)}`;
    }
    if (nowMin >= checkOutStart) {
      return 'Buổi học đã kết thúc';
    }
  } else {
    if (nowMin < checkOutStart) {
      return `Điểm danh cuối giờ mở từ ${formatMinutesToHHmm(checkOutStart)} đến ${formatMinutesToHHmm(checkOutEnd)}`;
    }
    if (nowMin > checkOutEnd) {
      return 'Buổi học đã kết thúc';
    }
  }

  return null;
}

function hasSessionStarted(item: StudentAttendanceRecord): boolean {
  const cls = item.classroom;
  if (!cls || !cls.date) return false;
  const now = new Date();
  const todayIso = toLocalIsoDate(now);
  if (todayIso > cls.date) return true;
  if (todayIso < cls.date) return false;
  const startMin = parseHHmmToMinutes(cls.startTime);
  if (Number.isNaN(startMin)) return false;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  return nowMin >= startMin;
}

function buildMonthCells(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  // Monday-first offset: JS getDay() is 0 (Sun) .. 6 (Sat)
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push(null);
  }
  const mm = String(monthIndex + 1).padStart(2, '0');
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(`${year}-${mm}-${String(d).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export const AttendanceScreen: React.FC = () => {
  const todayIso = useMemo(() => toLocalIsoDate(new Date()), []);
  const now = useMemo(() => new Date(), []);

  const [records, setRecords] = useState<StudentAttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [tappingKey, setTappingKey] = useState<string | null>(null);
  const [excusingSessionId, setExcusingSessionId] = useState<number | null>(null);

  // Calendar state
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0..11
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);

  // When non-null, shows the full attendance detail view for that date
  const [activeDetailDate, setActiveDetailDate] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<FilterValue>('ALL');

  const loadAttendances = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const list = await backendService.listMyAttendances();
      setRecords(list);
    } catch (err) {
      notifyApiError(err, 'Không tải được lịch sử điểm danh.');
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadAttendances();
    }, [loadAttendances]),
  );

  const handleTapAttendance = useCallback(
    async (sessionId: number, phase: 'CHECK_IN' | 'CHECK_OUT') => {
      const key = `${sessionId}-${phase}`;
      if (tappingKey) return;
      setTappingKey(key);
      try {
        const res = await backendService.tapMyAttendance(sessionId, phase);
        const phaseLabel =
          phase === 'CHECK_IN' ? 'điểm danh đầu giờ' : 'điểm danh cuối giờ';
        notifyApiSuccess(
          res.cardVerifiedByChip
            ? `Quẹt thẻ ${phaseLabel} thành công (đã ký xác thực chip ECDSA).`
            : `Đã ghi nhận ${phaseLabel} thành công.`,
        );
        await loadAttendances(false);
      } catch (err) {
        notifyApiError(err, 'Quẹt thẻ điểm danh thất bại.');
      } finally {
        setTappingKey(null);
      }
    },
    [tappingKey, loadAttendances],
  );

  const handleRequestExcuse = useCallback(
    (item: StudentAttendanceRecord) => {
      if (!item.sessionId || excusingSessionId !== null) return;
      const sessionId = item.sessionId;
      const used = item.classroom?.usedExcusedAbsences ?? 0;
      const max = item.classroom?.maxExcusedAbsences ?? 2;
      Alert.alert(
        'Xác nhận xin nghỉ phép',
        `Bạn muốn đăng ký nghỉ phép cho buổi "${item.classroom?.name ?? ''}${item.classroom?.sessionTitle ? ` · ${item.classroom.sessionTitle}` : ''}"?\n(Đã nghỉ phép: ${used}/${max} buổi)`,
        [
          { text: 'Hủy', style: 'cancel' },
          {
            text: 'Nghỉ phép',
            onPress: () => {
              void (async () => {
                setExcusingSessionId(sessionId);
                try {
                  const res = await backendService.requestMySessionExcuse(sessionId);
                  notifyApiSuccess(
                    `Đã đăng ký nghỉ phép thành công (${res.usedExcusedAbsences}/${res.maxExcusedAbsences} buổi).`,
                  );
                  await loadAttendances(false);
                } catch (err) {
                  notifyApiError(err, 'Không thể đăng ký nghỉ phép.');
                } finally {
                  setExcusingSessionId(null);
                }
              })();
            },
          },
        ],
      );
    },
    [excusingSessionId, loadAttendances],
  );

  // Group records by session date (YYYY-MM-DD)
  const recordsByDate = useMemo(() => {
    const map = new Map<string, StudentAttendanceRecord[]>();
    for (const r of records) {
      const dateKey = r.classroom?.date?.trim() || '';
      if (!dateKey) continue;
      const list = map.get(dateKey) ?? [];
      list.push(r);
      map.set(dateKey, list);
    }
    // Sort sessions within each day by startTime ascending
    for (const list of map.values()) {
      list.sort((a, b) =>
        (a.classroom?.startTime ?? '').localeCompare(b.classroom?.startTime ?? ''),
      );
    }
    return map;
  }, [records]);

  const monthCells = useMemo(
    () => buildMonthCells(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const selectedDaySessions = useMemo(
    () => recordsByDate.get(selectedDate) ?? [],
    [recordsByDate, selectedDate],
  );

  const detailDayRecords = useMemo(
    () => (activeDetailDate ? recordsByDate.get(activeDetailDate) ?? [] : []),
    [recordsByDate, activeDetailDate],
  );

  const detailStats = useMemo(() => {
    const total = detailDayRecords.length;
    const completed = detailDayRecords.filter((r) => r.completed).length;
    const onTime = detailDayRecords.filter((r) => r.checkInStatus === 'ON_TIME').length;
    const late = detailDayRecords.filter((r) => r.checkInStatus === 'LATE').length;
    const absent = detailDayRecords.filter((r) => r.checkInStatus === 'ABSENT').length;
    return { total, completed, onTime, late, absent };
  }, [detailDayRecords]);

  const filteredDetailRecords = useMemo(() => {
    if (selectedFilter === 'ALL') return detailDayRecords;
    if (selectedFilter === 'COMPLETED') {
      return detailDayRecords.filter((r) => r.completed);
    }
    return detailDayRecords.filter((r) => r.checkInStatus === selectedFilter);
  }, [detailDayRecords, selectedFilter]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDate(todayIso);
  };

  const openDayDetail = (isoDate: string) => {
    setSelectedFilter('ALL');
    setActiveDetailDate(isoDate);
  };

  // ==================== VIEW 2: CHI TIẾT ĐIỂM DANH THEO NGÀY ====================
  if (activeDetailDate) {
    return (
      <DashboardShell title={`Điểm danh · ${formatIsoToVi(activeDetailDate)}`}>
        <TouchableOpacity
          style={styles.backToCalendarBtn}
          activeOpacity={0.8}
          onPress={() => setActiveDetailDate(null)}
        >
          <Ionicons name="calendar-outline" size={16} color={COLORS.blue} />
          <Text style={styles.backToCalendarText}>Quay lại lịch học</Text>
        </TouchableOpacity>

        <SurfaceCard style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>
              Thống kê ngày {formatIsoToVi(activeDetailDate)}
            </Text>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: COLORS.blue }]}>
                {detailStats.completed}/{detailStats.total}
              </Text>
              <Text style={styles.statLabel}>Hoàn thành</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: '#16a34a' }]}>
                {detailStats.onTime}
              </Text>
              <Text style={styles.statLabel}>Đúng giờ</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: '#d97706' }]}>
                {detailStats.late}
              </Text>
              <Text style={styles.statLabel}>Muộn giờ</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: '#dc2626' }]}>
                {detailStats.absent}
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

        {filteredDetailRecords.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="Không có ca học phù hợp"
            detail="Thử chọn bộ lọc khác để xem danh sách ca học trong ngày này."
          />
        ) : (
          filteredDetailRecords.map((item) => {
            const isExcused = item.checkInStatus === 'EXCUSED';
            const inLabel = isExcused
              ? 'Nghỉ phép'
              : item.checkInStatus === 'ON_TIME'
                ? 'Đúng giờ'
                : item.checkInStatus === 'LATE'
                  ? `Muộn ${item.lateMinutes}p`
                  : 'Vắng mặt';
            const inColor = isExcused
              ? '#6366f1'
              : item.checkInStatus === 'ON_TIME'
                ? '#16a34a'
                : item.checkInStatus === 'LATE'
                  ? '#d97706'
                  : '#dc2626';

            const outLabel =
              item.checkOutStatus === 'EXCUSED' || isExcused
                ? 'Nghỉ phép'
                : item.checkOutStatus === 'CHECKED_OUT'
                  ? 'Đã ra đúng giờ'
                  : item.checkOutStatus === 'LEFT_EARLY'
                    ? 'Về sớm'
                    : 'Chưa ra';
            const outColor =
              item.checkOutStatus === 'EXCUSED' || isExcused
                ? '#6366f1'
                : item.checkOutStatus === 'CHECKED_OUT'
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
                      {item.classroom?.sessionTitle
                        ? ` · ${item.classroom.sessionTitle}`
                        : ''}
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
                      isExcused
                        ? styles.completedBadgeExcused
                        : item.completed
                          ? styles.completedBadgeOk
                          : styles.completedBadgePending,
                    ]}
                  >
                    <Ionicons
                      name={
                        isExcused
                          ? 'document-text-outline'
                          : item.completed
                            ? 'checkmark-circle'
                            : 'time-outline'
                      }
                      size={13}
                      color={
                        isExcused
                          ? '#4f46e5'
                          : item.completed
                            ? '#15803d'
                            : COLORS.secondaryText
                      }
                    />
                    <Text
                      style={[
                        styles.completedBadgeText,
                        {
                          color: isExcused
                            ? '#4f46e5'
                            : item.completed
                              ? '#15803d'
                              : COLORS.secondaryText,
                        },
                      ]}
                    >
                      {isExcused
                        ? 'Nghỉ phép'
                        : item.completed
                          ? 'Hoàn thành'
                          : 'Chưa hoàn thành'}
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

                {item.sessionId && !isExcused ? (() => {
                  const isLocked =
                    item.classroom?.classroomStatus === 'LOCKED' ||
                    item.classroom?.sessionStatus === 'LOCKED';
                  const canCheckIn = item.checkInStatus === 'ABSENT';
                  const canCheckOut =
                    !canCheckIn && item.checkOutStatus === 'NOT_CHECKED_OUT';

                  if (isLocked && (canCheckIn || canCheckOut)) {
                    return (
                      <View style={styles.lockedHint}>
                        <Ionicons
                          name="lock-closed-outline"
                          size={14}
                          color={COLORS.secondaryText}
                        />
                        <Text style={styles.lockedHintText}>
                          Ca học đã khóa, không thể điểm danh
                        </Text>
                      </View>
                    );
                  }

                  if (canCheckIn) {
                    const windowBlock = getTimeWindowBlockReason(item, 'CHECK_IN');
                    const busy = tappingKey === `${item.sessionId}-CHECK_IN`;
                    const busyExcuse = excusingSessionId === item.sessionId;
                    const canRequestExcuse = !hasSessionStarted(item);
                    return (
                      <View>
                        {windowBlock ? (
                          <View style={styles.windowHint}>
                            <Ionicons name="time-outline" size={14} color="#b45309" />
                            <Text style={styles.windowHintText}>{windowBlock}</Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={[
                              styles.tapBtn,
                              styles.tapBtnIn,
                              busy && styles.tapBtnDisabled,
                            ]}
                            disabled={tappingKey !== null || excusingSessionId !== null}
                            activeOpacity={0.85}
                            onPress={() =>
                              void handleTapAttendance(item.sessionId!, 'CHECK_IN')
                            }
                          >
                            {busy ? (
                              <ActivityIndicator size="small" color={COLORS.white} />
                            ) : (
                              <Ionicons
                                name="card-outline"
                                size={17}
                                color={COLORS.white}
                              />
                            )}
                            <Text style={styles.tapBtnText}>
                              {busy ? 'Đang quẹt thẻ…' : 'Quẹt thẻ điểm danh vào'}
                            </Text>
                          </TouchableOpacity>
                        )}
                        {canRequestExcuse ? (
                          <TouchableOpacity
                            style={[
                              styles.excuseBtn,
                              busyExcuse && styles.tapBtnDisabled,
                            ]}
                            disabled={tappingKey !== null || excusingSessionId !== null}
                            activeOpacity={0.85}
                            onPress={() => handleRequestExcuse(item)}
                          >
                            {busyExcuse ? (
                              <ActivityIndicator size="small" color="#4f46e5" />
                            ) : (
                              <Ionicons
                                name="calendar-clear-outline"
                                size={16}
                                color="#4f46e5"
                              />
                            )}
                            <Text style={styles.excuseBtnText}>
                              {busyExcuse
                                ? 'Đang gửi yêu cầu…'
                                : `Nghỉ phép (${item.classroom?.usedExcusedAbsences ?? 0}/${item.classroom?.maxExcusedAbsences ?? 2})`}
                            </Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    );
                  }

                  if (canCheckOut) {
                    const windowBlock = getTimeWindowBlockReason(item, 'CHECK_OUT');
                    if (windowBlock) {
                      return (
                        <View style={styles.windowHint}>
                          <Ionicons name="time-outline" size={14} color="#b45309" />
                          <Text style={styles.windowHintText}>{windowBlock}</Text>
                        </View>
                      );
                    }
                    const busy = tappingKey === `${item.sessionId}-CHECK_OUT`;
                    return (
                      <TouchableOpacity
                        style={[
                          styles.tapBtn,
                          styles.tapBtnOut,
                          busy && styles.tapBtnDisabled,
                        ]}
                        disabled={tappingKey !== null}
                        activeOpacity={0.85}
                        onPress={() =>
                          void handleTapAttendance(item.sessionId!, 'CHECK_OUT')
                        }
                      >
                        {busy ? (
                          <ActivityIndicator size="small" color={COLORS.white} />
                        ) : (
                          <Ionicons
                            name="exit-outline"
                            size={17}
                            color={COLORS.white}
                          />
                        )}
                        <Text style={styles.tapBtnText}>
                          {busy ? 'Đang quẹt thẻ…' : 'Quẹt thẻ điểm danh ra'}
                        </Text>
                      </TouchableOpacity>
                    );
                  }

                  return null;
                })() : null}
              </SurfaceCard>
            );
          })
        )}
      </DashboardShell>
    );
  }

  // ==================== VIEW 1: LỊCH ĐIỂM DANH ====================
  return (
    <DashboardShell title="Điểm danh">
      <SurfaceCard style={styles.calendarCard}>
        <View style={styles.calHeader}>
          <TouchableOpacity
            style={styles.calNavBtn}
            onPress={goPrevMonth}
            activeOpacity={0.75}
            accessibilityLabel="Tháng trước"
          >
            <Ionicons name="chevron-back" size={18} color={COLORS.navy} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.calTitleWrap}
            onPress={goToday}
            activeOpacity={0.75}
          >
            <Text style={styles.calTitle}>
              Tháng {viewMonth + 1} / {viewYear}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.calNavBtn}
            onPress={goNextMonth}
            activeOpacity={0.75}
            accessibilityLabel="Tháng sau"
          >
            <Ionicons name="chevron-forward" size={18} color={COLORS.navy} />
          </TouchableOpacity>
        </View>

        <View style={styles.weekdayRow}>
          {WEEKDAYS.map((day) => (
            <View key={day} style={styles.weekdayCell}>
              <Text style={styles.weekdayText}>{day}</Text>
            </View>
          ))}
        </View>

        <View style={styles.daysGrid}>
          {monthCells.map((iso, idx) => {
            if (!iso) {
              return <View key={`empty-${idx}`} style={styles.dayCell} />;
            }
            const dayNum = Number(iso.slice(8, 10));
            const isSelected = iso === selectedDate;
            const isToday = iso === todayIso;
            const hasSessions = (recordsByDate.get(iso)?.length ?? 0) > 0;

            return (
              <TouchableOpacity
                key={iso}
                style={styles.dayCell}
                activeOpacity={0.75}
                onPress={() => setSelectedDate(iso)}
              >
                <View
                  style={[
                    styles.dayCircle,
                    isToday && !isSelected && styles.dayCircleToday,
                    isSelected && styles.dayCircleSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isToday && !isSelected && styles.dayTextToday,
                      isSelected && styles.dayTextSelected,
                    ]}
                  >
                    {dayNum}
                  </Text>
                </View>
                <View style={styles.dotSlot}>
                  {hasSessions ? (
                    <View
                      style={[
                        styles.sessionDot,
                        isSelected && styles.sessionDotSelected,
                      ]}
                    />
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.calLegend}>
          <View style={styles.legendItem}>
            <View style={styles.sessionDot} />
            <Text style={styles.legendText}>Ngày có ca học</Text>
          </View>
          <TouchableOpacity onPress={goToday} activeOpacity={0.7}>
            <Text style={styles.todayLink}>Hôm nay</Text>
          </TouchableOpacity>
        </View>
      </SurfaceCard>

      <View style={styles.daySectionHeader}>
        <Text style={styles.daySectionTitle}>
          Ca học ngày {formatIsoToVi(selectedDate)}
        </Text>
        <View style={styles.dayCountPill}>
          <Text style={styles.dayCountText}>
            {selectedDaySessions.length} ca học
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.blue} />
        </View>
      ) : selectedDaySessions.length === 0 ? (
        <EmptyState
          icon="calendar-clear-outline"
          title="Không có ca học"
          detail={`Ngày ${formatIsoToVi(selectedDate)} chưa có ca học nào. Chọn ngày có chấm xanh trên lịch để xem và điểm danh.`}
        />
      ) : (
        selectedDaySessions.map((item) => {
          const statusBadge = item.completed
            ? { label: 'Hoàn thành', bg: '#dcfce7', color: '#15803d' }
            : item.checkInStatus === 'EXCUSED'
              ? { label: 'Nghỉ phép', bg: '#e0e7ff', color: '#4338ca' }
              : item.checkInStatus === 'ON_TIME'
                ? { label: 'Đã vào · Đúng giờ', bg: '#dbeafe', color: '#1d4ed8' }
                : item.checkInStatus === 'LATE'
                  ? {
                      label: `Đã vào · Muộn ${item.lateMinutes}p`,
                      bg: '#fef3c7',
                      color: '#b45309',
                    }
                  : { label: 'Chưa điểm danh', bg: '#fee2e2', color: '#b91c1c' };

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.82}
              onPress={() => openDayDetail(selectedDate)}
            >
              <SurfaceCard style={styles.sessionPreviewCard}>
                <View style={styles.sessionPreviewRow}>
                  <View style={styles.sessionTimeCol}>
                    <Text style={styles.sessionStartTime}>
                      {item.classroom?.startTime || '--:--'}
                    </Text>
                    <Text style={styles.sessionEndTime}>
                      {item.classroom?.endTime || '--:--'}
                    </Text>
                  </View>
                  <View style={styles.sessionPreviewDivider} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sessionPreviewTitle} numberOfLines={1}>
                      {item.classroom?.name ?? `Lớp #${item.classroomId}`}
                      {item.classroom?.sessionTitle
                        ? ` · ${item.classroom.sessionTitle}`
                        : ''}
                    </Text>
                    <Text style={styles.sessionPreviewRoom}>
                      Phòng: {item.classroom?.room || '—'}
                    </Text>
                    <View
                      style={[
                        styles.sessionStatusPill,
                        { backgroundColor: statusBadge.bg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.sessionStatusPillText,
                          { color: statusBadge.color },
                        ]}
                      >
                        {statusBadge.label}
                      </Text>
                    </View>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.secondaryText}
                  />
                </View>
              </SurfaceCard>
            </TouchableOpacity>
          );
        })
      )}
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  calendarCard: {
    marginBottom: 16,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  calNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.pageBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calTitleWrap: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  calTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.navy,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekdayCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekdayText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.secondaryText,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 3,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleToday: {
    borderWidth: 1.5,
    borderColor: COLORS.blue,
    backgroundColor: '#eff6ff',
  },
  dayCircleSelected: {
    backgroundColor: COLORS.blue,
  },
  dayText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.navy,
  },
  dayTextToday: {
    color: COLORS.blue,
    fontWeight: '700',
  },
  dayTextSelected: {
    color: COLORS.white,
    fontWeight: '700',
  },
  dotSlot: {
    height: 8,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16a34a',
  },
  sessionDotSelected: {
    backgroundColor: '#16a34a',
  },
  calLegend: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendText: {
    fontSize: 12,
    color: COLORS.secondaryText,
    fontWeight: '500',
  },
  todayLink: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.blue,
  },
  daySectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  daySectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navy,
  },
  dayCountPill: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dayCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
  },
  sessionPreviewCard: {
    marginBottom: 10,
  },
  sessionPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sessionTimeCol: {
    width: 48,
    alignItems: 'center',
  },
  sessionStartTime: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.navy,
  },
  sessionEndTime: {
    fontSize: 11.5,
    color: COLORS.secondaryText,
    marginTop: 2,
  },
  sessionPreviewDivider: {
    width: 2,
    height: 40,
    borderRadius: 1,
    backgroundColor: '#16a34a',
  },
  sessionPreviewTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.navy,
  },
  sessionPreviewRoom: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 2,
  },
  sessionStatusPill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  sessionStatusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  backToCalendarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#eff6ff',
    marginBottom: 12,
  },
  backToCalendarText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },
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
  completedBadgeExcused: {
    backgroundColor: '#eef2ff',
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
  tapBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 10,
  },
  tapBtnIn: {
    backgroundColor: COLORS.blue,
  },
  tapBtnOut: {
    backgroundColor: '#16a34a',
  },
  tapBtnDisabled: {
    opacity: 0.7,
  },
  tapBtnText: {
    color: COLORS.white,
    fontSize: 13.5,
    fontWeight: '700',
  },
  excuseBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    backgroundColor: '#eef2ff',
  },
  excuseBtnText: {
    color: '#4f46e5',
    fontSize: 13,
    fontWeight: '700',
  },
  lockedHint: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  lockedHintText: {
    fontSize: 12,
    color: COLORS.secondaryText,
    fontWeight: '500',
  },
  windowHint: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  windowHintText: {
    fontSize: 12,
    color: '#b45309',
    fontWeight: '600',
  },
});
