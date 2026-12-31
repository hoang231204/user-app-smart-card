import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  ChangePinDialog,
  DashboardShell,
  EmptyState,
  ForgotPinDialog,
  InfoRow,
  PinDialog,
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
  const { data, unlockProfileWithPin, changeCurrentCardPin } =
    useStudentDashboard();
  const [verifyPinOpen, setVerifyPinOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [submittingPin, setSubmittingPin] = useState(false);
  const [forgotPinOpen, setForgotPinOpen] = useState(false);

  const currentCard = getCurrentCard(data);
  const detailsUnlocked = Boolean(data?.detailsUnlocked);
  const mustChangePin = Boolean(
    currentCard?.status === 'ACTIVE' && currentCard.mustChangePin,
  );

  // Automatically prompt for PIN immediately when entering the Card screen while locked
  useFocusEffect(
    useCallback(() => {
      if (data && currentCard && !detailsUnlocked) {
        if (mustChangePin) {
          setPinDialogOpen(true);
        } else {
          setVerifyPinOpen(true);
        }
      }
    }, [data, currentCard, detailsUnlocked, mustChangePin]),
  );

  const handleUnlockCard = async (pin: string) => {
    setUnlocking(true);
    try {
      await unlockProfileWithPin(pin);
      setVerifyPinOpen(false);
      notifyApiSuccess('Xác thực PIN thành công. Đã giải mã thông tin thẻ.');
    } catch (err) {
      notifyApiError(err, 'Xác thực PIN thất bại.');
    } finally {
      setUnlocking(false);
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
      {data == null ? (
        <EmptyState
          icon="shield-outline"
          title="Chưa có thông tin thẻ"
          detail="Thông tin thẻ và trạng thái bảo mật chỉ được tải sau khi xác thực."
        />
      ) : !detailsUnlocked ? (
        <SurfaceCard style={styles.lockedCard}>
          <Ionicons
            name="lock-closed-outline"
            size={36}
            color={COLORS.blue}
          />
          <Text style={styles.lockedTitle}>Cần xác thực PIN để xem thẻ</Text>
          <Text style={styles.lockedDesc}>
            Thông tin thẻ sinh viên được mã hóa trên chip. Vui lòng nhập mã PIN
            thẻ để đọc và hiển thị chi tiết thẻ.
          </Text>
          {currentCard ? (
            <TouchableOpacity
              style={styles.unlockBtn}
              onPress={() => {
                if (mustChangePin) {
                  setPinDialogOpen(true);
                } else {
                  setVerifyPinOpen(true);
                }
              }}
              activeOpacity={0.85}
            >
              <Ionicons
                name={mustChangePin ? 'key-outline' : 'lock-open-outline'}
                size={18}
                color={COLORS.white}
              />
              <Text style={styles.changePinBtnText}>
                {mustChangePin
                  ? 'Đổi mã PIN mặc định (123456)'
                  : 'Nhập mã PIN để xem thẻ'}
              </Text>
            </TouchableOpacity>
          ) : null}
          {currentCard ? (
            <TouchableOpacity
              style={styles.forgotBtn}
              onPress={() => setForgotPinOpen(true)}
              activeOpacity={0.75}
            >
              <Text style={styles.forgotBtnText}>Quên mã PIN?</Text>
            </TouchableOpacity>
          ) : null}
        </SurfaceCard>
      ) : (
        <>
          <StudentCardPreview data={data} />

          <View style={styles.sectionGap}>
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
          </View>

          {currentCard ? (
            <>
              <TouchableOpacity
                style={styles.changePinBtn}
                onPress={() => setPinDialogOpen(true)}
                activeOpacity={0.85}
              >
                <Ionicons name="key-outline" size={18} color={COLORS.white} />
                <Text style={styles.changePinBtnText}>Đổi mã PIN</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.forgotBtn}
                onPress={() => setForgotPinOpen(true)}
                activeOpacity={0.75}
              >
                <Text style={styles.forgotBtnText}>Quên mã PIN?</Text>
              </TouchableOpacity>
            </>
          ) : null}
        </>
      )}

      <PinDialog
        visible={verifyPinOpen}
        submitting={unlocking}
        onCancel={() => setVerifyPinOpen(false)}
        onSubmit={(pin) => void handleUnlockCard(pin)}
      />

      <ChangePinDialog
        visible={pinDialogOpen}
        submitting={submittingPin}
        onCancel={() => setPinDialogOpen(false)}
        onSubmit={(oldPin, newPin) => void handleChangePin(oldPin, newPin)}
      />

      <ForgotPinDialog
        visible={forgotPinOpen}
        onClose={() => setForgotPinOpen(false)}
      />
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  lockedCard: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 18,
  },
  lockedTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.navy,
    textAlign: 'center',
  },
  lockedDesc: {
    marginTop: 8,
    fontSize: 13.5,
    color: COLORS.secondaryText,
    textAlign: 'center',
    lineHeight: 20,
  },
  unlockBtn: {
    marginTop: 18,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: COLORS.blue,
  },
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
  forgotBtn: {
    marginTop: 12,
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  forgotBtnText: {
    color: COLORS.blue,
    fontWeight: '600',
    fontSize: 14,
  },
});
