import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Image, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { concertService } from '../services/concertService';
import { bookingService } from '../services/bookingService';
import { favoriteService } from '../services/favoriteService';
import { COLORS, getBandColor } from '../utils/theme';
import { getConcertPoster } from '../utils/covers';
import { formatCurrency, formatDateFull, showAlert, openExternalUrl } from '../utils/format';

export default function ConcertDetailScreen({ route, navigation }) {
  const { concertId, slug, id } = route.params || {};
  const targetSlug = slug;
  const targetId = id || concertId;

  const [concert, setConcert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isFavorited, setIsFavorited] = useState(false);
  const [togglingFav, setTogglingFav] = useState(false);

  useEffect(() => {
    fetchConcertDetail();
  }, [targetSlug, targetId]);

  const fetchConcertDetail = async () => {
    try {
      setFetchError(null);
      let data = null;
      if (targetSlug) {
        const res = await concertService.getConcertBySlug(targetSlug);
        data = res?.data?.data || res?.data || null;
      } else if (targetId) {
        const res = await concertService.getConcerts({ limit: 50 });
        const list = res?.data?.data || res?.data || [];
        data = Array.isArray(list) ? list.find(c => String(c.id) === String(targetId)) : null;
      }
      setConcert(data);
      setIsFavorited(Boolean(data?.isFavorited));

      const categories =
        (data?.ticketCategories?.length ? data.ticketCategories : data?.ticket_categories) || [];
      const firstAvailable = categories.find(c => (c.available ?? 1) > 0) || categories[0] || null;
      setSelectedCategory(firstAvailable);
      setQuantity(1);
    } catch (error) {
      console.error('Error fetching concert detail:', error);
      setFetchError(error.response?.data?.message || error.message || 'Unable to load concert details.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!concert?.id || togglingFav) return;
    setTogglingFav(true);
    try {
      const res = await favoriteService.toggleFavorite(concert.id);
      const nextFav = res.data?.data?.favorited;
      setIsFavorited(typeof nextFav === 'boolean' ? nextFav : !isFavorited);
    } catch (err) {
      showAlert('Favorite', err.response?.data?.message || err.message || 'Failed to update favorite.');
    } finally {
      setTogglingFav(false);
    }
  };

  const proceedToPayment = async (bookingId) => {
    if (!bookingId) {
      navigation.navigate('Main', { screen: 'MyTickets' });
      return;
    }
    try {
      const payRes = await bookingService.createGatewayPayment(bookingId);
      const redirectUrl = payRes.data?.data?.snap_redirect_url;
      if (redirectUrl) {
        await openExternalUrl(redirectUrl);
      } else {
        showAlert('Payment', 'Payment link unavailable. Complete payment from My Passes.');
      }
    } catch (payErr) {
      const payMsg =
        payErr.response?.data?.message ||
        payErr.message ||
        'Gagal membuka payment gateway. Silakan lanjutkan dari menu Passes.';
      showAlert('Payment Gateway', payMsg);
    } finally {
      navigation.navigate('Main', { screen: 'MyTickets' });
    }
  };

  const handleSelectCategory = (cat) => {
    if (cat.available !== undefined && cat.available <= 0) return;
    setSelectedCategory(cat);
    const maxQty = Math.min(10, cat.available ?? 10);
    setQuantity(prev => Math.min(Math.max(1, prev), Math.max(1, maxQty)));
  };

  const handleCreateBooking = async () => {
    const categoryId = selectedCategory?.id || selectedCategory?.ticket_category_id;
    if (!categoryId) {
      showAlert('Kategori Tiket', 'Kategori tiket belum tersedia untuk konser ini.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookingService.createBooking({
        concert_id: concert.id,
        items: [
          {
            ticket_category_id: categoryId,
            quantity,
          },
        ],
      });

      const booking = res.data?.data;
      const bookingCode = booking?.booking_code || '';
      const promptMsg = `Booking ${bookingCode ? `(${bookingCode}) ` : ''}untuk ${quantity}x ${selectedCategory.name} berhasil dibuat dan menunggu pembayaran. Lanjutkan bayar via Midtrans sekarang?`;

      if (Platform.OS === 'web') {
        const payNow = window.confirm(promptMsg);
        if (payNow) {
          await proceedToPayment(booking?.id);
        } else {
          navigation.navigate('Main', { screen: 'MyTickets' });
        }
      } else {
        Alert.alert('Booking Dibuat 🎉', promptMsg, [
          {
            text: 'Bayar Nanti',
            style: 'cancel',
            onPress: () => navigation.navigate('Main', { screen: 'MyTickets' }),
          },
          {
            text: 'Bayar Sekarang',
            onPress: () => proceedToPayment(booking?.id),
          },
        ]);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Gagal membuat pesanan tiket.';
      showAlert('Gagal Beli Tiket', errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!concert) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.errorText}>{fetchError || 'Concert details unavailable'}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Text style={styles.backButtonText}>Go Back</Text>
            </TouchableOpacity>
            {fetchError && (
              <TouchableOpacity
                style={[styles.backButton, { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.gold }]}
                onPress={() => { setLoading(true); fetchConcertDetail(); }}
              >
                <Text style={[styles.backButtonText, { color: COLORS.gold }]}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const posterUri = getConcertPoster(concert);
  const bandColor = getBandColor(concert.artist_name);
  const categories =
    (concert.ticketCategories?.length ? concert.ticketCategories : concert.ticket_categories) || [];

  const minPrice = categories.length
    ? Math.min(...categories.map(c => Number(c.price)))
    : 0;
  const maxSelectableQty = Math.min(10, selectedCategory?.available ?? 10);
  const totalAmount = selectedCategory ? Number(selectedCategory.price) * quantity : minPrice;
  const canBook =
    Boolean(selectedCategory?.id || selectedCategory?.ticket_category_id) &&
    (selectedCategory?.available === undefined || selectedCategory.available > 0);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>

      {/* Floating Back Navigation Bar */}
      <View style={styles.topNav}>
        <TouchableOpacity style={styles.navBackBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.navBackText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle} numberOfLines={1}>{concert.title}</Text>
        <TouchableOpacity
          style={[styles.navBackBtn, isFavorited && styles.favBtnActive]}
          onPress={handleToggleFavorite}
          disabled={togglingFav}
        >
          <Text style={[styles.navFavText, isFavorited && { color: COLORS.error }]}>
            {isFavorited ? '♥' : '♡'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── Poster Banner Hero ── */}
        <View style={styles.heroContainer}>
          <Image source={{ uri: posterUri }} style={styles.heroImage} resizeMode="cover" />
          <View style={styles.heroOverlay} />

          <View style={styles.heroBadgeRow}>
            <Text style={[styles.artistTag, { color: bandColor.accent }]}>
              {concert.artist_name || 'LIVE CONCERT'}
            </Text>
          </View>

          <Text style={styles.heroTitle}>{concert.title}</Text>
        </View>

        <View style={styles.bodyContent}>
          {/* ── Info Cards ── */}
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>📅</Text>
              <View style={styles.infoCol}>
                <Text style={styles.infoLabel}>DATE & TIME</Text>
                <Text style={styles.infoVal}>{formatDateFull(concert.date)}</Text>
                <Text style={styles.infoSubVal}>Doors Open: 18:00 WIB</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>📍</Text>
              <View style={styles.infoCol}>
                <Text style={styles.infoLabel}>VENUE & LOCATION</Text>
                <Text style={styles.infoVal}>{concert.venue?.name || 'Main Stage Venue'}</Text>
                <Text style={styles.infoSubVal}>{concert.venue?.city || 'Indonesia'}</Text>
              </View>
            </View>
          </View>

          {/* ── Description ── */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>ABOUT THE EVENT</Text>
            <Text style={styles.descText}>
              {concert.description || `${concert.title} live experience by ${concert.artist_name || 'artist'}. Grab your digital ticket pass now on StageCase.`}
            </Text>
          </View>

          {/* ── Ticket Category Selection ── */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>SELECT TICKET CATEGORY</Text>
            {categories.length === 0 ? (
              <View style={styles.emptyCategoryBox}>
                <Text style={styles.emptyCategoryText}>
                  Ticket categories are not available yet for this concert.
                </Text>
              </View>
            ) : (
              <>
                {categories.map((cat, idx) => {
                  const isSelected = selectedCategory?.id
                    ? selectedCategory.id === cat.id
                    : selectedCategory?.name === cat.name;
                  const isSoldOut = cat.available !== undefined && cat.available <= 0;
                  return (
                    <TouchableOpacity
                      key={cat.id || cat.name || idx}
                      style={[
                        styles.tierCard,
                        isSelected && { borderColor: bandColor.accent, backgroundColor: COLORS.surface },
                        isSoldOut && { opacity: 0.45 },
                      ]}
                      onPress={() => handleSelectCategory(cat)}
                      disabled={isSoldOut}
                      activeOpacity={0.8}
                    >
                      <View style={styles.tierHeader}>
                        <Text style={styles.tierName}>{cat.name}</Text>
                        <Text style={styles.tierPrice}>{formatCurrency(cat.price)}</Text>
                      </View>
                      {cat.description && (
                        <Text style={styles.tierDesc}>{cat.description}</Text>
                      )}
                      {cat.available !== undefined && (
                        <Text style={styles.tierAvail}>
                          {isSoldOut ? 'Sold Out' : `${cat.available} tickets available`}
                        </Text>
                      )}
                      {isSelected && !isSoldOut && (
                        <View style={[styles.selectedCheck, { backgroundColor: bandColor.accent }]}>
                          <Text style={styles.checkText}>✓ SELECTED</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}

                {selectedCategory && (
                  <View style={styles.qtyCard}>
                    <View>
                      <Text style={styles.qtyLabel}>TICKET QUANTITY</Text>
                      <Text style={styles.qtySub}>Max {maxSelectableQty} per order</Text>
                    </View>
                    <View style={styles.qtyControls}>
                      <TouchableOpacity
                        style={[styles.qtyBtn, quantity <= 1 && styles.qtyBtnDisabled]}
                        onPress={() => setQuantity(q => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                      >
                        <Text style={styles.qtyBtnText}>−</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyValue}>{quantity}</Text>
                      <TouchableOpacity
                        style={[styles.qtyBtn, quantity >= maxSelectableQty && styles.qtyBtnDisabled]}
                        onPress={() => setQuantity(q => Math.min(maxSelectableQty, q + 1))}
                        disabled={quantity >= maxSelectableQty}
                      >
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </ScrollView>

      {/* ── Bottom Booking Bar ── */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomPriceCol}>
          <Text style={styles.bottomPriceLabel}>
            {selectedCategory ? `TOTAL (${quantity}x ${selectedCategory.name})` : 'TOTAL PRICE'}
          </Text>
          <Text style={styles.bottomPriceVal}>
            {canBook ? formatCurrency(totalAmount) : 'Unavailable'}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.bookBtn,
            { backgroundColor: bandColor.primary },
            (submitting || !canBook) && { opacity: 0.5 },
          ]}
          onPress={handleCreateBooking}
          disabled={submitting || !canBook}
          activeOpacity={0.88}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.ivory} size="small" />
          ) : (
            <Text style={styles.bookBtnText}>BUY TICKET →</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    zIndex: 10,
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
  navBackText: {
    color: COLORS.ivory,
    fontSize: 18,
    fontWeight: '800',
  },
  favBtnActive: {
    borderColor: COLORS.error,
    backgroundColor: 'rgba(248, 81, 73, 0.12)',
  },
  navFavText: {
    color: COLORS.ivory,
    fontSize: 17,
    fontWeight: '800',
  },
  navTitle: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    marginHorizontal: 10,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  heroContainer: {
    height: 240,
    width: '100%',
    position: 'relative',
    justifyContent: 'flex-end',
    padding: 20,
    backgroundColor: COLORS.card,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13, 17, 23, 0.65)',
  },
  heroBadgeRow: {
    marginBottom: 6,
  },
  artistTag: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: COLORS.ivory,
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 28,
  },
  bodyContent: {
    padding: 20,
    gap: 20,
  },
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },
  infoIcon: {
    fontSize: 20,
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
  },
  infoVal: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  infoSubVal: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  descText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  tierCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    position: 'relative',
    marginBottom: 10,
  },
  tierHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  tierName: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  tierPrice: {
    color: COLORS.gold,
    fontSize: 14,
    fontWeight: '800',
  },
  tierDesc: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  tierAvail: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 6,
    fontWeight: '600',
  },
  emptyCategoryBox: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    alignItems: 'center',
  },
  emptyCategoryText: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  qtyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginTop: 4,
  },
  qtyLabel: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  qtySub: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnDisabled: {
    opacity: 0.35,
  },
  qtyBtnText: {
    color: COLORS.ivory,
    fontSize: 18,
    fontWeight: '700',
  },
  qtyValue: {
    color: COLORS.gold,
    fontSize: 16,
    fontWeight: '900',
    minWidth: 20,
    textAlign: 'center',
  },
  selectedCheck: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 10,
  },
  checkText: {
    color: COLORS.ivory,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bottomPriceCol: {
    flex: 1,
  },
  bottomPriceLabel: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bottomPriceVal: {
    color: COLORS.gold,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  bookBtn: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  bookBtnText: {
    color: COLORS.ivory,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: COLORS.textPrimary,
    fontSize: 16,
    marginBottom: 16,
  },
  backButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backButtonText: {
    color: COLORS.ivory,
    fontWeight: '800',
  },
});
