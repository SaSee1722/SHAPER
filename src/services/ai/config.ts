import { Platform } from 'react-native';
import { getSetting, setSetting } from '@/database/repositories';

const BACKEND_URL_KEY = 'backend_url';
const DEFAULT_URL =
  process.env.EXPO_PUBLIC_SHAPER_API_URL?.trim() ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:8787' : 'http://localhost:8787');

export async function getBackendUrl(): Promise<string> {
  const saved = await getSetting(BACKEND_URL_KEY);
  return (saved || DEFAULT_URL).replace(/\/+$/, '');
}

export async function setBackendUrl(url: string): Promise<void> {
  await setSetting(BACKEND_URL_KEY, url.trim().replace(/\/+$/, ''));
}

export async function getClientToken(): Promise<string | null> {
  return process.env.EXPO_PUBLIC_SHAPER_CLIENT_TOKEN?.trim() || null;
}
