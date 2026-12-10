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

export const StudentCardPreview: React.FC<StudentCardPreviewProps> = ({
  data,
}) => {
  const currentCard = getCurrentCard(data);
  const photoUri = toPhotoDataUri(data?.student.photoBase64);

  return (
    <LinearGradient
      colors={[COLORS.cardGradientStart, COLORS.cardGradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.cardRow}>
        <View style={styles.leftCol}>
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
              {currentCard?.number
                ? `${data.student.code} · ${currentCard.number}`
                : data.student.code}
            </Text>
          ) : null}

          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {data == null
                ? 'TRẠNG THÁI CHƯA XÁC ĐỊNH'
                : `TRẠNG THÁI: ${getCardStatusLabel(currentCard?.status).toUpperCase()}`}
            </Text>
          </View>
        </View>

        {photoUri ? (
          <View style={styles.photoWrap}>
            <Image
              source={{ uri: photoUri }}
              style={styles.photo}
              resizeMode="cover"
            />
          </View>
        ) : null}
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
  cardRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  leftCol: {
    flex: 1,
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
  photoWrap: {
    justifyContent: 'center',
  },
  photo: {
    width: 66,
    height: 88,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
  },
});
