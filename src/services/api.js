import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { getToken, removeToken } from '../utils/storage';

const FALLBACK_DEV_IP = '192.168.1.9';
const API_PORT = '5000';

function resolveApiBase() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  }

  if (Platform.OS === 'web') {
    const host =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : 'localhost';
    return `http://${host}:${API_PORT}/api`;
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    '';
  const metroHost = hostUri.split(':')[0];

  if (metroHost) {
    const resolvedHost =
      Platform.OS === 'android' && (metroHost === 'localhost' || metroHost === '127.0.0.1')
        ? '10.0.2.2'
        : metroHost;
    return `http://${resolvedHost}:${API_PORT}/api`;
  }

  return `http://${FALLBACK_DEV_IP}:${API_PORT}/api`;
}

export const API_BASE = resolveApiBase();
export const SERVER_BASE = API_BASE.replace(/\/api\/?$/, '');

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token ke setiap request
api.interceptors.request.use(
  async (config) => {
    const method = (config.method || 'GET').toUpperCase();
    console.log('📤 API Request:', method, config.url);

    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  }
);

// Handle 401 -> hapus token & reset session
api.interceptors.response.use(
  (res) => {
    console.log('✅ API Response:', res.status, res.config.url);
    return res;
  },
  async (err) => {
    console.error('❌ API Error:', err.response?.status, err.config?.url, err.message);

    const url = err.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');
    if (err.response?.status === 401 && !isAuthAttempt) {
      console.log('🚪 Unauthorized - removing token');
      await removeToken();
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }
    return Promise.reject(err);
  }
);

export default api;
