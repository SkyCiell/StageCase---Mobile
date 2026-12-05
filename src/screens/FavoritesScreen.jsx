import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { favoriteService } from '../services/favoriteService';
import { COLORS } from '../utils/theme';
import { showAlert } from '../utils/format';
import ConcertCard from '../components/ConcertCard';

export default function FavoritesScreen({ navigation }) {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [removingId, setRemovingId] = useState(null);

  const fetchFavorites = useCallback(async () => {
    try {
      setFetchError(null);
      const res = await favoriteService.getFavorites();
      const list = res.data?.data || res.data || [];
      setFavorites(Array.isArray(list) ? list : []);
    } catch (err) {
      setFetchError(err.response?.data?.message || err.message || 'Unable to load favorites.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchFavorites();
    }, [fetchFavorites])
  );

  const handleRemoveFavorite = async (concertId) => {
    setRemovingId(concertId);
    try {
      await favoriteService.toggleFavorite(concertId);
      setFavorites(prev => prev.filter(item => (item.concert?.id || item.concert_id) !== concertId));
    } catch (err) {
      showAlert('Error', err.response?.data?.message || err.message || 'Failed to remove favorite.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topNav}>
        <TouchableOpacity style={styles.navBackBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.navBackText}>←</Text>
        </TouchableOpacity>
        <View style={styles.navCenter}>
          <Text style={styles.title}>Saved Concerts</Text>
          <Text style={styles.subtitle}>{favorites.length} favorite{favorites.length !== 1 ? 's' : ''}</Text>
        </View>
        <View style={{ width: 36 }} />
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
            style={styles.actionBtn}
            onPress={() => { setLoading(true); fetchFavorites(); }}
          >
            <Text style={styles.actionBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : favorites.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🤍</Text>
          <Text style={styles.emptyTitle}>No Saved Concerts</Text>
          <Text style={styles.emptySub}>
            Tap the heart icon on any concert detail page to save it to your wishlist.
          </Text>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('Main', { screen: 'Concerts' })}
          >
            <Text style={styles.actionBtnText}>Browse Concerts</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={favorites}
          keyExtractor={(item) => String(item.id || item.concert_id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchFavorites(); }}
              tintColor={COLORS.primary}
            />
          }
          renderItem={({ item }) => {
            const concert = item.concert;
            if (!concert) return null;
            const isRemoving = removingId === concert.id;
            return (
              <View style={styles.itemWrap}>
                <ConcertCard
                  concert={concert}
                  onPress={() => navigation.navigate('ConcertDetail', { slug: concert.slug, id: concert.id })}
                />
                <TouchableOpacity
                  style={[styles.removeBtn, isRemoving && { opacity: 0.5 }]}
                  onPress={() => handleRemoveFavorite(concert.id)}
                  disabled={isRemoving}
                  activeOpacity={0.8}
                >
                  <Text style={styles.removeBtnText}>
                    {isRemoving ? 'Removing...' : '♥ Remove from Saved'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          }}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 20, paddingBottom: 40 },
  itemWrap: { marginBottom: 14 },
  removeBtn: {
    marginTop: -10,
    marginBottom: 8,
    backgroundColor: 'rgba(248, 81, 73, 0.12)',
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  removeBtnText: { color: COLORS.error, fontSize: 12, fontWeight: '800' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 36 },
  emptyIcon: { fontSize: 52, marginBottom: 12 },
  emptyTitle: { color: COLORS.textPrimary, fontSize: 19, fontWeight: '800', marginBottom: 8 },
  emptySub: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 22,
  },
  actionBtn: {
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.gold,
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 12,
  },
  actionBtnText: { color: COLORS.ivory, fontSize: 13, fontWeight: '800' },
});
