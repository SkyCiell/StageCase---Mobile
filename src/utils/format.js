import { Alert, Linking, Platform } from 'react-native';

export function formatCurrency(amount, emptyLabel = 'IDR 0') {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return emptyLabel;
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function formatDateBadge(dateStr) {
  if (!dateStr) return { day: '—', month: 'TBA' };
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return { day: '—', month: 'TBA' };
  return {
    day: d.getDate(),
    month: d.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
  };
}

export function formatDateShort(dateStr) {
  if (!dateStr) return 'TBA';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'TBA';
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateFull(dateStr) {
  if (!dateStr) return 'Date TBA';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Date TBA';
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function showAlert(title, message) {
  if (Platform.OS === 'web') {
    window.alert(title ? `${title}: ${message}` : message);
  } else {
    Alert.alert(title, message);
  }
}

export function confirmAction(title, message, onConfirm, confirmLabel = 'Confirm') {
  if (Platform.OS === 'web') {
    if (window.confirm(message || title)) {
      onConfirm();
    }
  } else {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: confirmLabel, style: 'destructive', onPress: onConfirm },
    ]);
  }
}

export async function openExternalUrl(url) {
  if (!url) return false;
  if (Platform.OS === 'web') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return true;
  }
  await Linking.openURL(url);
  return true;
}
