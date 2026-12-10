import React, { useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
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
  const { data, unlockProfileWithPin, updateCurrentCardProfile, logout } =
    useStudentDashboard();
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editHometown, setEditHometown] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editPin, setEditPin] = useState('');

  const currentCard = getCurrentCard(data);
  const photoUri = toPhotoDataUri(data?.student.photoBase64);

  const openEditProfile = () => {
    if (!data) return;
    setEditFullName(data.student.name);
    setEditEmail(data.student.email);
    setEditPhone(data.student.phone);
    setEditHometown(data.student.hometown);
    setEditAddress(data.student.permanentAddress);
    setEditPin('');
    setEditOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!/^[0-9A-Za-z]{4,8}$/.test(editPin.trim())) {
      notifyApiError(new Error('Mã PIN thẻ phải gồm 4–8 ký tự.'));
      return;
    }
    setEditSaving(true);
    try {
      await updateCurrentCardProfile(editPin.trim(), {
        fullName: editFullName.trim(),
        email: editEmail.trim(),
        phone: editPhone.trim(),
        hometown: editHometown.trim(),
        permanentAddress: editAddress.trim(),
      });
      setEditOpen(false);
      notifyApiSuccess('Đã cập nhật hồ sơ trên thẻ và đồng bộ Backend!');
    } catch (err) {
      notifyApiError(err, 'Cập nhật hồ sơ thất bại.');
    } finally {
      setEditSaving(false);
    }
  };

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
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.unlockBtn}
                onPress={() => setPinModalOpen(true)}
              >
                <Ionicons
                  name="lock-open-outline"
                  size={18}
                  color={COLORS.white}
                />
                <Text style={styles.unlockBtnText}>Xác thực PIN</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={openEditProfile}
              >
                <Ionicons name="create-outline" size={18} color={COLORS.blue} />
                <Text style={styles.editBtnText}>Cập nhật hồ sơ thẻ</Text>
              </TouchableOpacity>
            </View>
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

      <Modal
        visible={editOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!editSaving) setEditOpen(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cập nhật hồ sơ trên thẻ (UC08)</Text>
            <ScrollView style={styles.modalScroll}>
              <Text style={styles.fieldLabel}>Họ tên</Text>
              <TextInput
                style={styles.fieldInput}
                value={editFullName}
                onChangeText={setEditFullName}
                editable={!editSaving}
              />
              <Text style={styles.fieldLabel}>Email</Text>
              <TextInput
                style={styles.fieldInput}
                value={editEmail}
                onChangeText={setEditEmail}
                autoCapitalize="none"
                editable={!editSaving}
              />
              <Text style={styles.fieldLabel}>Số điện thoại</Text>
              <TextInput
                style={styles.fieldInput}
                value={editPhone}
                onChangeText={setEditPhone}
                keyboardType="phone-pad"
                editable={!editSaving}
              />
              <Text style={styles.fieldLabel}>Quê quán</Text>
              <TextInput
                style={styles.fieldInput}
                value={editHometown}
                onChangeText={setEditHometown}
                editable={!editSaving}
              />
              <Text style={styles.fieldLabel}>Nơi thường trú</Text>
              <TextInput
                style={styles.fieldInput}
                value={editAddress}
                onChangeText={setEditAddress}
                editable={!editSaving}
              />
              <Text style={styles.fieldLabel}>Mã PIN thẻ (bắt buộc để ghi thẻ)</Text>
              <TextInput
                style={styles.fieldInput}
                value={editPin}
                onChangeText={setEditPin}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={8}
                placeholder="4–8 ký tự"
                editable={!editSaving}
              />
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                disabled={editSaving}
                onPress={() => setEditOpen(false)}
              >
                <Text style={styles.cancelBtnText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                disabled={editSaving}
                onPress={() => void handleSaveProfile()}
              >
                <Text style={styles.saveBtnText}>
                  {editSaving ? 'Đang ghi thẻ…' : 'Lưu & Ghi thẻ'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  actionRow: {
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.blue,
    borderRadius: 22,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.blue,
    borderRadius: 22,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  editBtnText: {
    color: COLORS.blue,
    fontWeight: '700',
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '85%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 18,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.navy,
    marginBottom: 12,
  },
  modalScroll: {
    maxHeight: 380,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryText,
    marginTop: 10,
    marginBottom: 4,
  },
  fieldInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.navy,
  },
  modalActions: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelBtnText: {
    color: COLORS.secondaryText,
    fontWeight: '600',
  },
  saveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: COLORS.blue,
  },
  saveBtnText: {
    color: COLORS.white,
    fontWeight: '700',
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
