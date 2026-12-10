import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';

interface PreviewNoticeProps {
  connected: boolean;
}

export const PreviewNotice: React.FC<PreviewNoticeProps> = ({ connected }) => {
  const message = connected
    ? 'ĐÃ KẾT NỐI SMART-CARD-BE: Số dư, thẻ, PIN và thanh toán đều đồng bộ thực với MySQL & Simulator qua Backend.'
    : 'Đang chờ dữ liệu từ smart-card-BE.';

  return (
    <View style={styles.container}>
      <Ionicons name="information-circle-outline" size={19} color={COLORS.blue} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    backgroundColor: COLORS.infoBg,
    borderWidth: 1,
    borderColor: COLORS.infoBorder,
    borderRadius: 12,
  },
  text: {
    flex: 1,
    fontSize: 12,
    color: COLORS.infoText,
    lineHeight: 17,
  },
});
