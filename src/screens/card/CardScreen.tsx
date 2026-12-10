import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
  const { data, scanCurrentCard, changeCurrentCardPin } =
    useStudentDashboard();
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [submittingPin, setSubmittingPin] = useState(false);
  const [scanning, setScanning] = useState(false);

  const currentCard = getCurrentCard(data);

  const handleScanCard = async () => {
    if (!currentCard || scanning) return;
    setScanning(true);
    try {
      const res = await scanCurrentCard();
      const status = res.cardStatus;
      notifyApiSuccess(
        `Quét thẻ OK · PIN validated: ${
          status?.pinValidated ? 'Có' : 'Chưa'
        } · còn ${status?.attemptsRemaining ?? 0} lần thử`,
      );
    } catch (err) {
      notifyApiError(err, 'Quét thẻ thất bại.');
    } finally {
      setScanning(false);
    }
  };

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
        <View style={styles.securityGap}>
          <SurfaceCard>
            <SectionTitle
              label="Bảo mật thẻ (qua Backend)"
              icon="shield-outline"
            />
            <Text style={styles.securityDesc}>
              Mọi lệnh kiểm tra thẻ và đổi PIN đi qua smart-card-BE tới Java
              Card Simulator.
            </Text>
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => void handleScanCard()}
                disabled={scanning}
              >
                <Text style={styles.outlineBtnText}>
                  {scanning ? 'Đang quét...' : 'Quét thẻ'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.filledBtn}
                onPress={() => setPinDialogOpen(true)}
              >
                <Text style={styles.filledBtnText}>Đổi mã PIN</Text>
              </TouchableOpacity>
            </View>
          </SurfaceCard>
        </View>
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
  securityGap: {
    marginTop: 16,
  },
  securityDesc: {
    marginTop: 12,
    fontSize: 12,
    color: COLORS.secondaryText,
    lineHeight: 18,
  },
  buttonRow: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  outlineBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.blue,
    backgroundColor: COLORS.white,
  },
  outlineBtnText: {
    color: COLORS.blue,
    fontWeight: '600',
    fontSize: 13,
  },
  filledBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: COLORS.blue,
  },
  filledBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },
});
