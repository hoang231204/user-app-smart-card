import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ChangePinDialog,
  DashboardShell,
  EmptyState,
  InfoRow,
  SectionTitle,
  StudentCardPreview,
  SurfaceCard,
} from '../../components';
import { COLORS } from '../../constants';
import { useStudentDashboard } from '../../hooks';
import {
  formatDate,
  getCardStatusLabel,
  getCurrentCard,
  notifyApiError,
  notifyApiSuccess,
} from '../../utils';

export const CardScreen: React.FC = () => {
  const { data, changeCurrentCardPin } = useStudentDashboard();
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [submittingPin, setSubmittingPin] = useState(false);

  const currentCard = getCurrentCard(data);

  const handleChangePin = async (oldPin: string, newPin: string) => {
    setSubmittingPin(true);
    try {
      await changeCurrentCardPin(oldPin, newPin);
      setPinDialogOpen(false);
      notifyApiSuccess('Đổi mã PIN thẻ thành công!');
    } catch (err) {
      notifyApiError(err, 'Đổi mã PIN thất bại.');
    } finally {
      setSubmittingPin(false);
    }
  };

  return (
    <DashboardShell title="Thẻ của tôi">
      <StudentCardPreview data={data} />

      <View style={styles.sectionGap}>
        {data == null ? (
          <EmptyState
            icon="shield-outline"
            title="Chưa có thông tin thẻ"
            detail="Thông tin thẻ và trạng thái bảo mật chỉ được tải sau khi xác thực."
          />
        ) : (
          <SurfaceCard>
            <SectionTitle label="Chi tiết thẻ" icon="card-outline" />
            <View style={styles.infoWrap}>
              <InfoRow label="Số thẻ" value={currentCard?.number ?? '—'} />
              <InfoRow
                label="Trạng thái"
                value={getCardStatusLabel(currentCard?.status)}
              />
              {currentCard ? (
                <InfoRow
                  label="Trạng thái PIN"
                  value={
                    currentCard.pinBlocked
                      ? 'Đã khóa PIN'
                      : `Hoạt động (còn ${currentCard.pinAttemptsRemaining ?? 3} lần thử)`
                  }
                />
              ) : null}
              <InfoRow
                label="Ngày cấp"
                value={currentCard ? formatDate(currentCard.issuedAt) : '—'}
              />
              {data.cards.length > 1 ? (
                <InfoRow
                  label="Thẻ cũ"
                  value={`${data.cards.length - 1} thẻ đã thay thế`}
                />
              ) : null}
            </View>
          </SurfaceCard>
        )}
      </View>

      {data && currentCard ? (
        <TouchableOpacity
          style={styles.changePinBtn}
          onPress={() => setPinDialogOpen(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="key-outline" size={18} color={COLORS.white} />
          <Text style={styles.changePinBtnText}>Đổi mã PIN</Text>
        </TouchableOpacity>
      ) : null}

      <ChangePinDialog
        visible={pinDialogOpen}
        submitting={submittingPin}
        onCancel={() => setPinDialogOpen(false)}
        onSubmit={(oldPin, newPin) => void handleChangePin(oldPin, newPin)}
      />
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  sectionGap: {
    marginTop: 20,
  },
  infoWrap: {
    marginTop: 15,
  },
  changePinBtn: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: COLORS.blue,
  },
  changePinBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 15,
  },
});
