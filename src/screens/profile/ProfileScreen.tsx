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

  return (
    <DashboardShell title="Hồ sơ">
      {data == null ? (
        <EmptyState
          icon="person-outline"
          title="Chưa đăng nhập"
          detail="Hồ sơ chỉ hiển thị sau khi đăng nhập JWT."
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
            <InfoRow label="Họ tên" value={data.student.name} />
            <InfoRow label="Mã sinh viên" value={data.student.code} />
            <InfoRow label="Email" value={data.student.email} />
            <InfoRow
              label="Số điện thoại"
              value={data.student.phone || '—'}
            />
            <InfoRow label="Quê quán" value={data.student.hometown || '—'} />
            <InfoRow
              label="Nơi thường trú"
              value={data.student.permanentAddress || '—'}
            />
            <InfoRow
              label="Họ tên bố"
              value={data.student.fatherName || '—'}
            />
            <InfoRow
              label="Họ tên mẹ"
              value={data.student.motherName || '—'}
            />
            <InfoRow label="Khoa" value={data.student.faculty} />
            <InfoRow label="Ngành" value={data.student.major} />
            <InfoRow label="Lớp" value={data.student.className} />
            <InfoRow label="Trạng thái" value={data.student.status} />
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
                Xác thực PIN để giải mã hồ sơ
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
