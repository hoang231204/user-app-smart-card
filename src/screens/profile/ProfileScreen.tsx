import React, { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  ChangePasswordDialog,
  ChangePinDialog,
  EmptyState,
  PinDialog,
  SectionTitle,
  SurfaceCard,
} from '../../components';
import { COLORS } from '../../constants';
import { useStudentDashboard } from '../../hooks';
import { backendService } from '../../services';
import {
  getCurrentCard,
  notifyApiError,
  notifyApiSuccess,
  toPhotoDataUri,
} from '../../utils';

export const ProfileScreen: React.FC = () => {
  const {
    data,
    loading,
    error,
    refreshDashboard,
    unlockProfileWithPin,
    changeCurrentCardPin,
    logout,
  } = useStudentDashboard();
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [changePinOpen, setChangePinOpen] = useState(false);
  const [changingPin, setChangingPin] = useState(false);
  const [changePassOpen, setChangePassOpen] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  const currentCard = getCurrentCard(data);
  const detailsUnlocked = Boolean(data?.detailsUnlocked);
  const mustChangePin = Boolean(
    currentCard?.status === 'ACTIVE' && currentCard.mustChangePin,
  );

  // Automatically prompt for PIN immediately when entering Student Profile while locked
  useFocusEffect(
    useCallback(() => {
      if (data && currentCard && !detailsUnlocked) {
        if (mustChangePin) {
          setChangePinOpen(true);
        } else {
          setPinModalOpen(true);
        }
      }
    }, [data, currentCard, detailsUnlocked, mustChangePin]),
  );
  const photoUri = detailsUnlocked ? toPhotoDataUri(data?.student.photoBase64) : null;
  const initials = (
    (detailsUnlocked ? data?.student.name?.trim() : data?.student.code?.trim()) || 'S'
  )
    .charAt(0)
    .toUpperCase();

  const handleUnlock = async (pin: string) => {
    setSubmitting(true);
    try {
      await unlockProfileWithPin(pin);
      setPinModalOpen(false);
      notifyApiSuccess('Đã đọc và giải mã hồ sơ từ thẻ thành công.');
    } catch (err) {
      notifyApiError(err, 'Xác thực PIN thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForceChangePin = async (oldPin: string, newPin: string) => {
    setChangingPin(true);
    try {
      await changeCurrentCardPin(oldPin, newPin);
      setChangePinOpen(false);
      notifyApiSuccess('Đổi mã PIN mặc định thành công! Hãy nhập PIN mới để xem hồ sơ.');
    } catch (err) {
      notifyApiError(err, 'Đổi mã PIN thất bại.');
    } finally {
      setChangingPin(false);
    }
  };

  const handleLogoutPress = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: () => {
          logout();
          notifyApiSuccess('Đã đăng xuất khỏi hệ thống.');
        },
      },
    ]);
  };

  const rawProfileRows: Array<{
    label: string;
    value?: string | null;
    icon: keyof typeof Ionicons.glyphMap;
  }> = data
    ? [
        {
          label: 'Ngày sinh',
          value: data.student.dateOfBirth,
          icon: 'calendar-outline',
        },
        { label: 'Email', value: data.student.email, icon: 'mail-outline' },
        {
          label: 'Số điện thoại',
          value: data.student.phone,
          icon: 'call-outline',
        },
        {
          label: 'Quê quán',
          value: data.student.hometown,
          icon: 'location-outline',
        },
        {
          label: 'Nơi thường trú',
          value: data.student.permanentAddress,
          icon: 'home-outline',
        },
        {
          label: 'Họ tên bố',
          value: data.student.fatherName,
          icon: 'person-outline',
        },
        {
          label: 'Số điện thoại bố',
          value: data.student.fatherPhone,
          icon: 'call-outline',
        },
        {
          label: 'Họ tên mẹ',
          value: data.student.motherName,
          icon: 'person-outline',
        },
        {
          label: 'Số điện thoại mẹ',
          value: data.student.motherPhone,
          icon: 'call-outline',
        },
        { label: 'Khoa', value: data.student.faculty, icon: 'school-outline' },
        { label: 'Ngành', value: data.student.major, icon: 'book-outline' },
        {
          label: 'Lớp',
          value: data.student.className,
          icon: 'people-outline',
        },
      ]
    : [];

  const profileRows = rawProfileRows.filter(
    (
      row,
    ): row is {
      label: string;
      value: string;
      icon: keyof typeof Ionicons.glyphMap;
    } => {
      const trimmed = row.value?.trim();
      return Boolean(trimmed && trimmed !== '—' && trimmed !== '-');
    },
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => void refreshDashboard()}
            tintColor={COLORS.blue}
          />
        }
      >
        <View style={styles.container}>
          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={COLORS.error}
              />
              <Text style={styles.errorBannerText} numberOfLines={2}>
                {error}
              </Text>
            </View>
          ) : null}

          {data == null ? (
            <EmptyState
              icon="person-outline"
              title="Chưa có dữ liệu hồ sơ"
              detail="Thông tin sinh viên sẽ hiển thị sau khi kết nối thành công với hệ thống."
            />
          ) : (
            <>
              <LinearGradient
                colors={[COLORS.cardGradientStart, COLORS.cardGradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroCard}
              >
                <View style={styles.avatarOuter}>
                  {photoUri ? (
                    <Image
                      source={{ uri: photoUri }}
                      style={styles.heroAvatarImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.heroAvatarFallback}>
                      <Text style={styles.heroAvatarInitials}>{initials}</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.heroName}>
                  {detailsUnlocked && data.student.name
                    ? data.student.name
                    : `Xin chào! ${data.student.code}`}
                </Text>
                <Text style={styles.heroCode}>{data.student.code}</Text>

                <View style={styles.heroStatusPill}>
                  <View style={styles.heroStatusDot} />
                  <Text style={styles.heroStatusText}>
                    {data.student.status}
                  </Text>
                </View>
              </LinearGradient>

              <SurfaceCard style={styles.infoCard}>
                <SectionTitle
                  label="Thông tin sinh viên"
                  icon="id-card-outline"
                />

                {detailsUnlocked ? (
                  <View style={styles.rowsWrap}>
                    {profileRows.map((row, idx) => (
                      <View
                        key={row.label}
                        style={[
                          styles.infoRow,
                          idx < profileRows.length - 1 && styles.infoRowBorder,
                        ]}
                      >
                        <View style={styles.infoLabelCol}>
                          <Ionicons
                            name={row.icon}
                            size={16}
                            color={COLORS.blue}
                          />
                          <Text style={styles.infoLabel}>{row.label}</Text>
                        </View>
                        <Text style={styles.infoValue}>{row.value}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={32}
                      color={COLORS.blue}
                    />
                    <Text
                      style={{
                        marginTop: 10,
                        fontSize: 13.5,
                        color: COLORS.secondaryText,
                        textAlign: 'center',
                        lineHeight: 20,
                      }}
                    >
                      Thông tin cá nhân được mã hóa lưu trên thẻ. Vui lòng nhập mã
                      PIN thẻ để đọc và giải mã thông tin.
                    </Text>
                    {currentCard ? (
                      <TouchableOpacity
                        style={[styles.unlockBtn, { width: '100%' }]}
                        onPress={() => {
                          if (mustChangePin) {
                            setChangePinOpen(true);
                          } else {
                            setPinModalOpen(true);
                          }
                        }}
                        activeOpacity={0.85}
                      >
                        <Ionicons
                          name={mustChangePin ? 'key-outline' : 'lock-open-outline'}
                          size={18}
                          color={COLORS.white}
                        />
                        <Text style={styles.unlockBtnText}>
                          {mustChangePin
                            ? 'Đổi mã PIN mặc định (123456)'
                            : 'Nhập mã PIN để xem thông tin'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                )}
              </SurfaceCard>
            </>
          )}

          <TouchableOpacity
            style={styles.changePassBtn}
            onPress={() => setChangePassOpen(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="key-outline" size={19} color={COLORS.blue} />
            <Text style={styles.changePassBtnText}>Đổi mật khẩu đăng nhập</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={handleLogoutPress}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={19} color={COLORS.error} />
            <Text style={styles.logoutBtnText}>Đăng xuất</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <ChangePinDialog
        visible={changePinOpen}
        submitting={changingPin}
        onCancel={() => setChangePinOpen(false)}
        onSubmit={(oldPin, newPin) => void handleForceChangePin(oldPin, newPin)}
      />

      <PinDialog
        visible={pinModalOpen}
        submitting={submitting}
        onCancel={() => setPinModalOpen(false)}
        onSubmit={(pin) => void handleUnlock(pin)}
      />

      <ChangePasswordDialog
        visible={changePassOpen}
        submitting={changingPass}
        onCancel={() => setChangePassOpen(false)}
        onSubmit={(currentPassword, newPassword, confirmPassword) => {
          void (async () => {
            setChangingPass(true);
            try {
              await backendService.changePassword({
                currentPassword,
                newPassword,
                confirmPassword,
              });
              setChangePassOpen(false);
              notifyApiSuccess('Đổi mật khẩu đăng nhập thành công!');
            } catch (err) {
              notifyApiError(err, 'Đổi mật khẩu thất bại.');
            } finally {
              setChangingPass(false);
            }
          })();
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.pageBackground,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 500,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    marginBottom: 14,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.error,
  },
  heroCard: {
    borderRadius: 22,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#274F9A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  avatarOuter: {
    width: 92,
    height: 92,
    borderRadius: 46,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.85)',
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarImg: {
    width: '100%',
    height: '100%',
  },
  heroAvatarFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarInitials: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.white,
  },
  heroName: {
    marginTop: 14,
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.white,
    textAlign: 'center',
  },
  heroCode: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.cardMeta,
    letterSpacing: 0.5,
  },
  heroStatusPill: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#4ADE80',
  },
  heroStatusText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  infoCard: {
    marginTop: 18,
    padding: 18,
  },
  rowsWrap: {
    marginTop: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  infoRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  infoLabelCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 118,
  },
  infoLabel: {
    fontSize: 13,
    color: COLORS.secondaryText,
    fontWeight: '500',
  },
  infoValue: {
    flex: 1,
    fontSize: 13,
    color: COLORS.navy,
    fontWeight: '700',
    textAlign: 'right',
  },
  unlockBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.blue,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  unlockBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  changePassBtn: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
  },
  changePassBtnText: {
    color: COLORS.blue,
    fontWeight: '700',
    fontSize: 14,
  },
  logoutBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  logoutBtnText: {
    color: COLORS.error,
    fontWeight: '700',
    fontSize: 14,
  },
});
