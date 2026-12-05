import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { notificationService } from '../services/notificationService';
import { COLORS } from '../utils/theme';
import { formatDateShort, showAlert } from '../utils/format';

export default function NotificationsScreen({ navigation }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      setFetchError(null);
      const res = await notificationService.getNotifications();
      const list = res.data?.data || res.data || [];
      setNotifications(Array.isArray(list) ? list : []);
    } catch (err) {
      setFetchError(err.response?.data?.message || err.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchNotifications();
    }, [fetchNotifications])
  );

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const handleMarkRead = async (item) => {
    if (item.is_read) return;
    try {
      await notificationService.markAsRead(item.id);
      setNotifications(prev => prev.map(n => (n.id === item.id ? { ...n, is_read: true } : n)));
    } catch (err) {
      showAlert('Error', err.response?.data?.message || err.message || 'Failed to update notification.');
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      showAlert('Error', err.response?.data?.message || err.message || 'Failed to mark all as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topNav}>
        <TouchableOpacity style={styles.navBackBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.navBackText}>←</Text>
        </TouchableOpacity>
        <View style={styles.navCenter}>
          <Text style={styles.title}>Notifications</Text>
          <Text style={styles.subtitle}>{unreadCount} unread</Text>
        </View>
        <TouchableOpacity
          style={[styles.markAllBtn, (unreadCount === 0 || markingAll) && { opacity: 0.4 }]}
          onPress={handleMarkAllRead}
          disabled={unreadCount === 0 || markingAll}
        >
          <Text style={styles.markAllText}>{markingAll ? '...' : 'Read All'}</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : fetchError ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📡</Text>
          <Text style={styles.emptyTitle}>Connection Error</Text>
          <Text style={styles.emptySub}>{fetchError}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => { setLoading(true); fetchNotifications(); }}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🔔</Text>
          <Text style={styles.emptyTitle}>No Notifications</Text>
          <Text style={styles.emptySub}>
            Booking confirmations, payment updates, and concert alerts will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchNotifications(); }}
              tintColor={COLORS.primary}
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, !item.is_read && styles.cardUnread]}
              onPress={() => handleMarkRead(item)}
              activeOpacity={0.85}
            >
              <View style={styles.cardHeader}>
                <View style={styles.typePill}>
                  <Text style={styles.typeText}>{(item.type || 'system').toUpperCase()}</Text>
                </View>
                <View style={styles.metaRight}>
                  <Text style={styles.dateText}>{formatDateShort(item.createdAt)}</Text>
                  {!item.is_read && <View style={styles.unreadDot} />}
                </View>
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMessage}>{item.message}</Text>
              {!item.is_read && (
                <Text style={styles.tapHint}>Tap to mark as read</Text>
              )}
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  navBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  navBackText: { color: COLORS.ivory, fontSize: 18, fontWeight: '800' },
  navCenter: { alignItems: 'center' },
  title: { color: COLORS.textPrimary, fontSize: 17, fontWeight: '900' },
  subtitle: { color: COLORS.textMuted, fontSize: 11, marginTop: 1 },
  markAllBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.gold,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  markAllText: { color: COLORS.gold, fontSize: 11, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 20, gap: 12, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
  },
  cardUnread: {
    borderColor: COLORS.gold,
    backgroundColor: COLORS.surface,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  typePill: {
    backgroundColor: COLORS.primarySubtle,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeText: { color: COLORS.lightJade, fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },
  metaRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateText: { color: COLORS.textMuted, fontSize: 10 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.gold },
  cardTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800', marginBottom: 4 },
  cardMessage: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
  tapHint: { color: COLORS.gold, fontSize: 10, fontWeight: '700', marginTop: 8 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 36 },
  emptyIcon: { fontSize: 52, marginBottom: 12 },
  emptyTitle: { color: COLORS.textPrimary, fontSize: 19, fontWeight: '800', marginBottom: 8 },
  emptySub: { color: COLORS.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 20 },
  retryBtn: {
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.gold,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: { color: COLORS.ivory, fontSize: 13, fontWeight: '800' },
});
