import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';
import { StudentDashboardData } from '../types';
import { getCurrentCard } from '../utils';

interface StudentCardPreviewProps {
  data?: StudentDashboardData | null;
}

export const StudentCardPreview: React.FC<StudentCardPreviewProps> = ({
  data,
}) => {
  const currentCard = getCurrentCard(data);

  return (
    <LinearGradient
      colors={[COLORS.cardGradientStart, COLORS.cardGradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.headerRow}>
        <Ionicons name="school-outline" size={23} color={COLORS.white} />
        <Text style={styles.brandText}>SMART STUDENT CARD</Text>
      </View>

      <View style={styles.spacer} />

      <Text style={styles.subtitle}>THẺ SINH VIÊN</Text>
      <Text style={styles.studentName} numberOfLines={1}>
        {data?.student.name ?? 'Chưa có thẻ được liên kết'}
      </Text>
      {data ? (
        <Text style={styles.cardMeta} numberOfLines={1}>
          {data.student.code} · {currentCard?.number ?? ''}
        </Text>
      ) : null}

      <View style={styles.badge}>
        <Text style={styles.badgeText}>
          {data == null
            ? 'TRẠNG THÁI CHƯA XÁC ĐỊNH'
            : `TRẠNG THÁI: ${currentCard?.status ?? 'UNKNOWN'}`}
        </Text>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    height: 198,
    padding: 22,
    borderRadius: 20,
    shadowColor: '#274F9A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandText: {
    color: COLORS.white,
    fontSize: 11,
    letterSpacing: 1.4,
    fontWeight: '700',
  },
  spacer: {
    flex: 1,
  },
  subtitle: {
    color: COLORS.cardSubtitle,
    fontSize: 10,
    letterSpacing: 1.7,
  },
  studentName: {
    marginTop: 7,
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 17,
  },
  cardMeta: {
    marginTop: 2,
    color: COLORS.cardMeta,
    fontSize: 11,
  },
  badge: {
    marginTop: 13,
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: COLORS.cardBadgeBg,
    borderRadius: 6,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 9,
    letterSpacing: 0.7,
    fontWeight: '600',
  },
});
