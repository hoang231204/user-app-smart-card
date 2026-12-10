import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';

interface SectionTitleProps {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const SectionTitle: React.FC<SectionTitleProps> = ({ label, icon }) => {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={18} color={COLORS.blue} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  label: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: '700',
  },
});
