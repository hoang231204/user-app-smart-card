import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';
import { StudentDashboardData } from '../types';
import { getCardStatusLabel, getCurrentCard, toPhotoDataUri } from '../utils';

interface StudentCardPreviewProps {
  data?: StudentDashboardData | null;
}

function getStatusDotColor(status?: string | null): string {
  switch (status) {
    case 'ACTIVE':
      return '#4ADE80';
    case 'PENDING':
      return '#FBBF24';
    case 'SUSPENDED':
    case 'BLOCKED':
    case 'REVOKED':
      return '#F87171';
    default:
      return '#CBD5E1';
  }
}

export const StudentCardPreview: React.FC<StudentCardPreviewProps> = ({
  data,
}) => {
  const currentCard = getCurrentCard(data);
  const photoUri = toPhotoDataUri(data?.student.photoBase64);
  const statusLabel =
    data == null
      ? 'CHƯA XÁC ĐỊNH'
      : getCardStatusLabel(currentCard?.status).toUpperCase();
  const dotColor = getStatusDotColor(currentCard?.status);

  return (
    <View style={styles.shadowWrap}>
      <LinearGradient
        colors={['#0B1E47', '#183C86', '#2563EB']}
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        {/* Decorative light orbs */}
        <View style={styles.orbTopRight} pointerEvents="none" />
        <View style={styles.orbBottomLeft} pointerEvents="none" />

        {/* Header: Brand + Status Pill */}
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <View style={styles.brandIconBox}>
              <Ionicons name="school-outline" size={16} color={COLORS.white} />
            </View>
            <View>
              <Text style={styles.brandTitle}>SMART STUDENT CARD</Text>
              <Text style={styles.brandSub}>THẺ SINH VIÊN THÔNG MINH</Text>
            </View>
          </View>

          <View style={styles.statusPill}>
            <View style={[styles.statusDot, { backgroundColor: dotColor }]} />
            <Text style={styles.statusText} numberOfLines={1}>
              {statusLabel}
            </Text>
          </View>
        </View>

        {/* Middle: Chip + Student Name/Class & Portrait Photo */}
        <View style={styles.middleRow}>
          <View style={styles.infoCol}>
            <View style={styles.chipRow}>
              <View style={styles.emvChip}>
                <View style={styles.emvLineH} />
                <View style={styles.emvLineV} />
              </View>
              <Ionicons
                name="wifi-outline"
                size={18}
                color="rgba(255,255,255,0.65)"
                style={styles.contactlessIcon}
              />
            </View>

            <Text style={styles.studentName} numberOfLines={1}>
              {data == null
                ? 'Chưa có thẻ được liên kết'
                : data.detailsUnlocked && data.student.name
                  ? data.student.name
                  : '••••••••••••'}
            </Text>
            {data?.detailsUnlocked &&
            data.student.faculty &&
            data.student.faculty !== '—' &&
            data.student.faculty !== '-' ? (
              <Text style={styles.studentFaculty} numberOfLines={1}>
                {data.student.faculty}
              </Text>
            ) : data && !data.detailsUnlocked ? (
              <Text style={styles.studentFaculty} numberOfLines={1}>
                Xác thực PIN để giải mã từ thẻ
              </Text>
            ) : null}
          </View>

          {photoUri ? (
            <View style={styles.photoFrame}>
              <Image
                source={{ uri: photoUri }}
                style={styles.photo}
                resizeMode="cover"
              />
            </View>
          ) : null}
        </View>

        {/* Footer: Card Number & Student Code */}
        <View style={styles.footerRow}>
          <View style={styles.footerItem}>
            <Text style={styles.footerLabel}>SỐ THẺ</Text>
            <Text style={styles.footerValue} numberOfLines={1}>
              {currentCard?.number ?? 'Chưa cấp số thẻ'}
            </Text>
          </View>

          <View style={styles.footerItemRight}>
            <Text style={styles.footerLabel}>MÃ SINH VIÊN</Text>
            <Text style={styles.footerValue} numberOfLines={1}>
              {data?.student.code ?? '—'}
            </Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  shadowWrap: {
    width: '100%',
    borderRadius: 22,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 8,
  },
  card: {
    width: '100%',
    minHeight: 206,
    padding: 20,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'space-between',
  },
  orbTopRight: {
    position: 'absolute',
    top: -46,
    right: -36,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(147, 197, 253, 0.14)',
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -60,
    left: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  brandIconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    color: COLORS.white,
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: '800',
  },
  brandSub: {
    marginTop: 1,
    color: 'rgba(219, 234, 254, 0.78)',
    fontSize: 8.5,
    letterSpacing: 1,
    fontWeight: '600',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.34)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  middleRow: {
    marginTop: 14,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  infoCol: {
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  emvChip: {
    width: 34,
    height: 24,
    borderRadius: 5,
    backgroundColor: '#E2C275',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emvLineH: {
    position: 'absolute',
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(120, 88, 24, 0.45)',
  },
  emvLineV: {
    position: 'absolute',
    height: '100%',
    width: 1,
    backgroundColor: 'rgba(120, 88, 24, 0.45)',
  },
  contactlessIcon: {
    transform: [{ rotate: '90deg' }],
  },
  studentName: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  studentFaculty: {
    marginTop: 3,
    color: 'rgba(219, 234, 254, 0.85)',
    fontSize: 11.5,
    fontWeight: '500',
  },
  photoFrame: {
    width: 62,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.72)',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  footerRow: {
    paddingTop: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.2)',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerItem: {
    flex: 1,
  },
  footerItemRight: {
    alignItems: 'flex-end',
  },
  footerLabel: {
    color: 'rgba(191, 219, 254, 0.72)',
    fontSize: 8.5,
    letterSpacing: 1,
    fontWeight: '600',
  },
  footerValue: {
    marginTop: 2,
    color: COLORS.white,
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
});
