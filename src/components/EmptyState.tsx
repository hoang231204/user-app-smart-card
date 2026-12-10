import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';
import { SurfaceCard } from './SurfaceCard';

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  detail: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  detail,
}) => {
  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.iconBox}>
        <Ionicons name={icon} size={24} color={COLORS.emptyIcon} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.detail}>{detail}</Text>
    </SurfaceCard>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 13,
    backgroundColor: COLORS.iconBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: 14,
    fontSize: 14,
    color: COLORS.navy,
    fontWeight: '700',
    textAlign: 'center',
  },
  detail: {
    marginTop: 5,
    fontSize: 12,
    color: COLORS.emptyDetail,
    lineHeight: 18,
    textAlign: 'center',
  },
});
