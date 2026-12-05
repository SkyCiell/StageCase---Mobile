import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/userService';
import { COLORS } from '../utils/theme';
import { confirmAction, showAlert } from '../utils/format';

export default function ProfileScreen({ navigation }) {
  const { user, logout, updateUser } = useAuth();

  // Edit Profile Modal
  const [editVisible, setEditVisible] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password Modal
  const [pwVisible, setPwVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const openEditProfile = () => {
    setNameInput(user?.name || '');
    setPhoneInput(user?.phone || '');
    setEditVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!nameInput.trim()) {
      showAlert('Validation', 'Full name cannot be empty.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await userService.updateProfile({
        name: nameInput.trim(),
        phone: phoneInput.trim(),
      });
      const updated = res.data?.data;
      updateUser(updated || { name: nameInput.trim(), phone: phoneInput.trim() });
      setEditVisible(false);
      showAlert('Success', 'Profile updated successfully.');
    } catch (err) {
      showAlert('Update Failed', err.response?.data?.message || err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showAlert('Validation', 'Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 8) {
      showAlert('Validation', 'New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showAlert('Validation', 'New password confirmation does not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await userService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPwVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showAlert('Success', 'Password updated successfully.');
    } catch (err) {
      showAlert('Change Password Failed', err.response?.data?.message || err.message || 'Could not change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    confirmAction(
      'Sign Out',
      'Are you sure you want to log out of StageCase?',
      async () => { await logout(); },
      'Sign Out'
    );
  };

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : 'SC';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Fan Profile</Text>
        <Text style={styles.subtitle}>StageCase Account & Preferences</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <View style={styles.userCard}>
          <View style={styles.avatarWrapper}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.userName}>{user?.name || 'StageCase Fan'}</Text>
          <Text style={styles.userEmail}>{user?.email || 'fan@stagecase.id'}</Text>

          <View style={styles.badgeRow}>
            <View style={styles.memberBadge}>
              <Text style={styles.memberBadgeText}>
                {user?.role === 'admin' ? '★ STAGECASE ADMIN' : '★ OFFICIAL PASS MEMBER'}
              </Text>
            </View>
          </View>
        </View>

        {/* Details List */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeader}>ACCOUNT DETAILS</Text>
            <TouchableOpacity style={styles.inlineEditBtn} onPress={openEditProfile}>
              <Text style={styles.inlineEditText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={openEditProfile}
            activeOpacity={0.8}
          >
            <Text style={styles.menuIcon}>👤</Text>
            <View style={styles.menuCol}>
              <Text style={styles.menuLabel}>FULL NAME</Text>
              <Text style={styles.menuVal}>{user?.name || 'Not specified'}</Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => showAlert('Profile Info', `Email: ${user?.email || 'Not specified'}`)}
            activeOpacity={0.8}
          >
            <Text style={styles.menuIcon}>✉️</Text>
            <View style={styles.menuCol}>
              <Text style={styles.menuLabel}>EMAIL ADDRESS</Text>
              <Text style={styles.menuVal}>{user?.email || 'Not specified'}</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={openEditProfile}
            activeOpacity={0.8}
          >
            <Text style={styles.menuIcon}>📱</Text>
            <View style={styles.menuCol}>
              <Text style={styles.menuLabel}>PHONE NUMBER</Text>
              <Text style={styles.menuVal}>{user?.phone || 'Tap to add phone number'}</Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => setPwVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.actionIcon}>🔒</Text>
            <Text style={styles.actionText}>Change Account Password</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>MY ACTIVITY & EXPLORE</Text>

          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate('MyTickets')}
            activeOpacity={0.7}
          >
            <Text style={styles.actionIcon}>🎟️</Text>
            <Text style={styles.actionText}>View My Digital E-Tickets</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate('Favorites')}
            activeOpacity={0.7}
          >
            <Text style={styles.actionIcon}>♥</Text>
            <Text style={styles.actionText}>Saved Concerts (Wishlist)</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.7}
          >
            <Text style={styles.actionIcon}>🔔</Text>
            <Text style={styles.actionText}>Notifications</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate('Concerts')}
            activeOpacity={0.7}
          >
            <Text style={styles.actionIcon}>🎤</Text>
            <Text style={styles.actionText}>Explore Upcoming Concerts</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        </View>

        {user?.role === 'admin' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>ADMIN MANAGEMENT</Text>
            <TouchableOpacity
              style={[styles.actionItem, { borderColor: COLORS.gold }]}
              onPress={() => navigation.navigate('AdminConcerts')}
              activeOpacity={0.7}
            >
              <Text style={styles.actionIcon}>🛠️</Text>
              <Text style={styles.actionText}>Manage Concerts (Create / Edit / Delete)</Text>
              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.88}>
          <Text style={styles.logoutText}>SIGN OUT</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editVisible} transparent animationType="fade" onRequestClose={() => setEditVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <Text style={styles.modalLabel}>FULL NAME</Text>
            <TextInput
              style={styles.modalInput}
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Your full name"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.modalLabel}>PHONE NUMBER</Text>
            <TextInput
              style={styles.modalInput}
              value={phoneInput}
              onChangeText={setPhoneInput}
              placeholder="08123456789"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="phone-pad"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, savingProfile && { opacity: 0.6 }]}
                onPress={handleSaveProfile}
                disabled={savingProfile}
              >
                <Text style={styles.saveBtnText}>{savingProfile ? 'Saving...' : 'Save Changes'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={pwVisible} transparent animationType="fade" onRequestClose={() => setPwVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Change Password</Text>
            <Text style={styles.modalLabel}>CURRENT PASSWORD</Text>
            <TextInput
              style={styles.modalInput}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
            />

            <Text style={styles.modalLabel}>NEW PASSWORD (MIN 8 CHARS)</Text>
            <TextInput
              style={styles.modalInput}
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
            />

            <Text style={styles.modalLabel}>CONFIRM NEW PASSWORD</Text>
            <TextInput
              style={styles.modalInput}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setPwVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, savingPassword && { opacity: 0.6 }]}
                onPress={handleChangePassword}
                disabled={savingPassword}
              >
                <Text style={styles.saveBtnText}>{savingPassword ? 'Updating...' : 'Update Password'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  scrollContent: {
    padding: 20,
    gap: 20,
    paddingBottom: 40,
  },
  userCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center',
  },
  avatarWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: COLORS.ivory,
    fontSize: 24,
    fontWeight: '900',
  },
  userName: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  userEmail: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginBottom: 14,
  },
  badgeRow: {
    flexDirection: 'row',
  },
  memberBadge: {
    backgroundColor: COLORS.goldSubtle,
    borderWidth: 1,
    borderColor: COLORS.gold,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 100,
  },
  memberBadgeText: {
    color: COLORS.gold,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 14,
  },
  menuIcon: {
    fontSize: 20,
  },
  menuCol: {
    flex: 1,
  },
  menuLabel: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  menuVal: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 12,
  },
  actionIcon: {
    fontSize: 20,
  },
  actionText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  arrow: {
    color: COLORS.gold,
    fontSize: 20,
    fontWeight: '800',
  },
  logoutBtn: {
    backgroundColor: 'rgba(248, 81, 73, 0.15)',
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  logoutText: {
    color: COLORS.error,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineEditBtn: {
    backgroundColor: COLORS.primarySubtle,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  inlineEditText: {
    color: COLORS.lightJade,
    fontSize: 11,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(13, 17, 23, 0.85)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 8,
  },
  modalLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 10,
    marginBottom: 5,
  },
  modalInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: COLORS.ivory,
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.gold,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveBtnText: {
    color: COLORS.ivory,
    fontSize: 13,
    fontWeight: '800',
  },
});
