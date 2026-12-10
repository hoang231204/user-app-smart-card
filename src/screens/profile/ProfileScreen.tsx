import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  DashboardShell,
  EmptyState,
  InfoRow,
  PinDialog,
  SectionTitle,
  SurfaceCard,
} from '../../components';
import { COLORS } from '../../constants';
import { useStudentDashboard } from '../../hooks';
import {
  getCurrentCard,
  notifyApiError,
  notifyApiSuccess,
  toPhotoDataUri,
} from '../../utils';

export const ProfileScreen: React.FC = () => {
  const { data, unlockProfileWithPin, logout } = useStudentDashboard();
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const currentCard = getCurrentCard(data);
  const photoUri = toPhotoDataUri(data?.student.photoBase64);

  const handleUnlock = async (pin: string) => {
    setSubmitting(true);
    try {
      await unlockProfileWithPin(pin);
      setPinModalOpen(false);
      notifyApiSuccess('Đã giải mã hồ sơ sinh viên từ Backend.');
    } catch (err) {
      notifyApiError(err, 'Xác thực PIN thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    logout();
    notifyApiSuccess('Đã đăng xuất khỏi hệ thống.');
  };

  const profileRows = data
    ? [
      { label: 'Họ tên', value: data.student.name },
      { label: 'Mã sinh viên', value: data.student.code },
      { label: 'Email', value: data.student.email },
      { label: 'Số điện thoại', value: data.student.phone },
      { label: 'Quê quán', value: data.student.hometown },
      { label: 'Nơi thường trú', value: data.student.permanentAddress },
      { label: 'Họ tên bố', value: data.student.fatherName },
      { label: 'Họ tên mẹ', value: data.student.motherName },
      { label: 'Khoa', value: data.student.faculty },
      { label: 'Ngành', value: data.student.major },
      { label: 'Lớp', value: data.student.className },
      { label: 'Trạng thái', value: data.student.status },
    ].filter((row): row is { label: string; value: string } => {
      const trimmed = row.value?.trim();
      return Boolean(trimmed && trimmed !== '—' && trimmed !== '-');
    })
    : [];

  return (
    <DashboardShell title="Hồ sơ">
      {data == null ? (
        <EmptyState
          icon="person-outline"
          title="Chưa đăng nhập"
          detail=""
        />
      ) : (
        <SurfaceCard>
          <SectionTitle label="Hồ sơ sinh viên" icon="person-outline" />
          {photoUri ? (
            <View style={styles.photoRow}>
              <Image
                source={{ uri: photoUri }}
                style={styles.photo}
                resizeMode="cover"
              />
              <Text style={styles.photoCaption}>Ảnh thẻ sinh viên</Text>
            </View>
          ) : null}
          <View style={styles.rowsWrap}>
            {profileRows.map((row) => (
              <InfoRow key={row.label} label={row.label} value={row.value} />
            ))}
          </View>

          {currentCard ? (
            <TouchableOpacity
              style={styles.unlockBtn}
              onPress={() => setPinModalOpen(true)}
            >
              <Ionicons
                name="lock-open-outline"
                size={18}
                color={COLORS.white}
              />
              <Text style={styles.unlockBtnText}>
                Xác thực PIN
              </Text>
            </TouchableOpacity>
          ) : null}
        </SurfaceCard>
      )}

      {data ? (
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.blue} />
          <Text style={styles.logoutBtnText}>Đăng xuất</Text>
        </TouchableOpacity>
      ) : null}

      <PinDialog
        visible={pinModalOpen}
        submitting={submitting}
        onCancel={() => setPinModalOpen(false)}
        onSubmit={(pin) => void handleUnlock(pin)}
      />
    </DashboardShell>
  );
};

const styles = StyleSheet.create({
  photoRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  photo: {
    width: 72,
    height: 96,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  photoCaption: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  rowsWrap: {
    marginTop: 14,
  },
  unlockBtn: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.blue,
    borderRadius: 22,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
  },
  unlockBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },
  logoutBtn: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.blue,
    backgroundColor: COLORS.white,
    alignSelf: 'center',
  },
  logoutBtnText: {
    color: COLORS.blue,
    fontWeight: '600',
    fontSize: 14,
  },
});
