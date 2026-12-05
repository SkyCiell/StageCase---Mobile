import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
  ActivityIndicator, RefreshControl, Modal, ScrollView, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { adminService } from '../services/adminService';
import { COLORS } from '../utils/theme';
import { confirmAction, formatDateShort, showAlert } from '../utils/format';

const STATUS_OPTIONS = ['upcoming', 'ongoing', 'completed', 'cancelled'];

function defaultFutureDate() {
  const d = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

export default function AdminConcertsScreen({ navigation }) {
  const [concerts, setConcerts] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Concert Create / Edit Modal
  const [formVisible, setFormVisible] = useState(false);
  const [editingConcert, setEditingConcert] = useState(null);
  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState('Crayon Case');
  const [venueId, setVenueId] = useState('');
  const [date, setDate] = useState(defaultFutureDate());
  const [time, setTime] = useState('19:30:00');
  const [status, setStatus] = useState('upcoming');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  // Quick Ticket Category Create Modal
  const [catConcert, setCatConcert] = useState(null);
  const [catName, setCatName] = useState('Regular');
  const [catPrice, setCatPrice] = useState('350000');
  const [catQuota, setCatQuota] = useState('100');
  const [catDesc, setCatDesc] = useState('General admission pass');

  const fetchData = useCallback(async () => {
    try {
      const [concertRes, venueRes] = await Promise.all([
        adminService.getConcerts({ limit: 50 }),
        adminService.getVenues({ limit: 50 }),
      ]);
      const concertList = concertRes.data?.data || [];
      const venueList = venueRes.data?.data || [];
      setConcerts(concertList);
      setVenues(venueList);
    } catch (err) {
      showAlert('Admin Error', err.response?.data?.message || err.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const openCreateModal = () => {
    setEditingConcert(null);
    setTitle('');
    setArtistName('Crayon Case');
    setVenueId(venues[0]?.id || '');
    setDate(defaultFutureDate());
    setTime('19:30:00');
    setStatus('upcoming');
    setDescription('');
    setIsFeatured(false);
    setFormVisible(true);
  };

  const openEditModal = (concert) => {
    setEditingConcert(concert);
    setTitle(concert.title || '');
    setArtistName(concert.artist_name || 'Crayon Case');
    setVenueId(concert.venue_id || concert.venue?.id || venues[0]?.id || '');
    setDate(concert.date || defaultFutureDate());
    setTime(concert.time || '19:30:00');
    setStatus(concert.status || 'upcoming');
    setDescription(concert.description || '');
    setIsFeatured(!!concert.is_featured);
    setFormVisible(true);
  };

  const handleSaveConcert = async () => {
    if (!title.trim() || !venueId || !date.trim() || !time.trim()) {
      showAlert('Validation', 'Title, venue, date (YYYY-MM-DD), and time (HH:MM:SS) are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        artist_name: artistName.trim() || 'Crayon Case',
        venue_id: venueId,
        date: date.trim(),
        time: time.trim(),
        status,
        description: description.trim(),
        is_featured: isFeatured,
      };

      if (editingConcert) {
        await adminService.updateConcert(editingConcert.id, payload);
        showAlert('Success', 'Concert updated successfully.');
      } else {
        const res = await adminService.createConcert(payload);
        const created = res.data?.data;
        if (created?.id && payload.artist_name) {
          await adminService.updateConcert(created.id, { artist_name: payload.artist_name });
        }
        showAlert('Success', 'Concert created! Add a ticket category so users can book tickets.');
      }

      setFormVisible(false);
      await fetchData();
    } catch (err) {
      showAlert('Save Failed', err.response?.data?.message || err.message || 'Failed to save concert.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConcert = (concert) => {
    confirmAction(
      'Delete Concert',
      `Delete "${concert.title}"? Related ticket categories and bookings will also be removed.`,
      async () => {
        try {
          await adminService.deleteConcert(concert.id);
          setConcerts(prev => prev.filter(c => c.id !== concert.id));
          showAlert('Deleted', 'Concert deleted successfully.');
        } catch (err) {
          showAlert('Delete Failed', err.response?.data?.message || err.message || 'Could not delete concert.');
        }
      },
      'Delete'
    );
  };

  const handleCreateCategory = async () => {
    const priceNum = Number(catPrice);
    const quotaNum = parseInt(catQuota, 10);
    if (!catName.trim() || Number.isNaN(priceNum) || priceNum < 0 || Number.isNaN(quotaNum) || quotaNum <= 0) {
      showAlert('Validation', 'Please enter valid category name, price, and quota (> 0).');
      return;
    }

    setSaving(true);
    try {
      await adminService.createTicketCategory({
        concert_id: catConcert.id,
        name: catName.trim(),
        price: priceNum,
        quota: quotaNum,
        description: catDesc.trim(),
      });
      setCatConcert(null);
      showAlert('Success', `Ticket category "${catName.trim()}" added.`);
    } catch (err) {
      showAlert('Failed', err.response?.data?.message || err.message || 'Could not add category.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topNav}>
        <TouchableOpacity style={styles.navBackBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.navBackText}>←</Text>
        </TouchableOpacity>
        <View style={styles.navCenter}>
          <Text style={styles.title}>Manage Concerts</Text>
          <Text style={styles.subtitle}>Admin CRUD • {concerts.length} shows</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={openCreateModal}>
          <Text style={styles.addBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={concerts}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchData(); }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No concerts yet. Tap "+ New" to create one.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.artistLabel}>{item.artist_name || 'LIVE CONCERT'}</Text>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>{(item.status || 'upcoming').toUpperCase()}</Text>
                </View>
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMeta}>
                📅 {formatDateShort(item.date)} • 📍 {item.venue?.name || 'Venue TBA'}
              </Text>
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => openEditModal(item)}
                >
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.catBtn}
                  onPress={() => {
                    setCatName('Regular');
                    setCatPrice('350000');
                    setCatQuota('100');
                    setCatDesc('General admission pass');
                    setCatConcert(item);
                  }}
                >
                  <Text style={styles.catBtnText}>+ Ticket Tier</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDeleteConcert(item)}
                >
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Create / Edit Concert Modal */}
      <Modal visible={formVisible} transparent animationType="slide" onRequestClose={() => setFormVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editingConcert ? 'Edit Concert' : 'Create Concert'}</Text>
            <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>TITLE</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Crayon Case Live in Jakarta"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>ARTIST NAME</Text>
              <TextInput
                style={styles.input}
                value={artistName}
                onChangeText={setArtistName}
                placeholder="e.g. Crayon Case"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>VENUE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
                {venues.map(v => {
                  const selected = venueId === v.id;
                  return (
                    <TouchableOpacity
                      key={v.id}
                      style={[styles.pill, selected && styles.pillActive]}
                      onPress={() => setVenueId(v.id)}
                    >
                      <Text style={[styles.pillText, selected && styles.pillTextActive]}>
                        {v.name} ({v.city})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.label}>DATE (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.input}
                value={date}
                onChangeText={setDate}
                placeholder="2026-12-20"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>TIME (HH:MM:SS)</Text>
              <TextInput
                style={styles.input}
                value={time}
                onChangeText={setTime}
                placeholder="19:30:00"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.label}>STATUS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
                {STATUS_OPTIONS.map(opt => {
                  const selected = status === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[styles.pill, selected && styles.pillActive]}
                      onPress={() => setStatus(opt)}
                    >
                      <Text style={[styles.pillText, selected && styles.pillTextActive]}>
                        {opt.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.switchRow}>
                <Text style={styles.label}>FEATURED SHOW</Text>
                <Switch
                  value={isFeatured}
                  onValueChange={setIsFeatured}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor={isFeatured ? COLORS.gold : COLORS.textMuted}
                />
              </View>

              <Text style={styles.label}>DESCRIPTION</Text>
              <TextInput
                style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
                value={description}
                onChangeText={setDescription}
                placeholder="Concert details..."
                placeholderTextColor={COLORS.textMuted}
                multiline
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setFormVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                onPress={handleSaveConcert}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Ticket Category Modal */}
      <Modal visible={!!catConcert} transparent animationType="fade" onRequestClose={() => setCatConcert(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Ticket Tier</Text>
            <Text style={styles.modalSub}>{catConcert?.title}</Text>

            <Text style={styles.label}>CATEGORY NAME</Text>
            <TextInput
              style={styles.input}
              value={catName}
              onChangeText={setCatName}
              placeholder="VIP / Regular"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>PRICE (IDR)</Text>
            <TextInput
              style={styles.input}
              value={catPrice}
              onChangeText={setCatPrice}
              keyboardType="numeric"
              placeholder="350000"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>QUOTA</Text>
            <TextInput
              style={styles.input}
              value={catQuota}
              onChangeText={setCatQuota}
              keyboardType="numeric"
              placeholder="100"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>DESCRIPTION</Text>
            <TextInput
              style={styles.input}
              value={catDesc}
              onChangeText={setCatDesc}
              placeholder="Category benefits"
              placeholderTextColor={COLORS.textMuted}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setCatConcert(null)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                onPress={handleCreateCategory}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>{saving ? 'Adding...' : 'Add Tier'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  addBtn: {
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.gold,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: { color: COLORS.ivory, fontSize: 12, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 20, gap: 14, paddingBottom: 40 },
  emptyBox: { padding: 32, alignItems: 'center' },
  emptyText: { color: COLORS.textMuted, fontSize: 13 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  artistLabel: { color: COLORS.gold, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  statusBadge: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusText: { color: COLORS.textSecondary, fontSize: 9, fontWeight: '800' },
  cardTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800', marginBottom: 4 },
  cardMeta: { color: COLORS.textMuted, fontSize: 12, marginBottom: 12 },
  cardActions: { flexDirection: 'row', gap: 8 },
  editBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  editBtnText: { color: COLORS.ivory, fontSize: 12, fontWeight: '700' },
  catBtn: {
    flex: 1,
    backgroundColor: COLORS.primarySubtle,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  catBtnText: { color: COLORS.lightJade, fontSize: 12, fontWeight: '700' },
  deleteBtn: {
    flex: 1,
    backgroundColor: 'rgba(248, 81, 73, 0.14)',
    borderWidth: 1,
    borderColor: COLORS.error,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteBtnText: { color: COLORS.error, fontSize: 12, fontWeight: '700' },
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
    padding: 18,
  },
  modalTitle: { color: COLORS.textPrimary, fontSize: 18, fontWeight: '900', marginBottom: 4 },
  modalSub: { color: COLORS.gold, fontSize: 12, fontWeight: '700', marginBottom: 10 },
  label: { color: COLORS.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginTop: 10, marginBottom: 5 },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.ivory,
    fontSize: 13,
  },
  pillRow: { marginBottom: 4 },
  pill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginRight: 8,
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.gold },
  pillText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '700' },
  pillTextActive: { color: COLORS.ivory },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelBtnText: { color: COLORS.textSecondary, fontWeight: '700', fontSize: 13 },
  saveBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.gold,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveBtnText: { color: COLORS.ivory, fontWeight: '800', fontSize: 13 },
});
