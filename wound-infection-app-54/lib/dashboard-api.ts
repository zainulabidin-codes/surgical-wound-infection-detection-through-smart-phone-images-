import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { db } from '@/lib/firebase';

export type DashboardUser = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  role?: string;
};

export type DashboardPrediction = {
  id: string;
  userId: string;
  imageUri?: string;
  riskLevel?: 'healthy' | 'infected';
  probabilities?: {
    healthy?: number;
    infected?: number;
  };
  recommendation?: string;
  quality?: {
    pass?: boolean;
    issues?: string[];
  };
  timestamp: string;
};

export type ServiceProbe = {
  ok: boolean;
  status: number;
  url: string;
  label: string;
  detail: string;
};

export const APP_ENDPOINTS = [
  {
    title: 'Firebase Auth',
    items: ['Sign in', 'Sign up', 'Auth state listener'],
  },
  {
    title: 'Firestore',
    items: ['users', 'predictions'],
  },
  {
    title: 'Node backend',
    items: ['GET /health', 'POST /image/predict', 'POST /image/quality-check'],
  },
  {
    title: 'Python ML service',
    items: ['GET /health', 'POST /predict', 'POST /quality-check'],
  },
];

function resolveLocalHost() {
  if (typeof window !== 'undefined' && window.location.hostname) {
    return window.location.hostname;
  }

  const hostUri = Constants.expoConfig?.hostUri ?? Constants.manifest?.debuggerHost;
  if (hostUri) {
    return hostUri.split(':')[0];
  }

  return 'localhost';
}

export function getBackendBaseUrl() {
  return `http://${resolveLocalHost()}:3000`;
}

export function getMlBaseUrl() {
  return `http://${resolveLocalHost()}:8000`;
}

export async function probeService(url: string, label: string): Promise<ServiceProbe> {
  try {
    const response = await fetch(url);
    const payloadText = await response.text();
    const detail = payloadText || `HTTP ${response.status}`;

    return {
      ok: response.ok,
      status: response.status,
      url,
      label,
      detail,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      url,
      label,
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function loadCollection<T extends { id: string }>(collectionName: string) {
  const snapshot = await db.collection(collectionName).get();
  return snapshot.docs.map((doc) => ({ id: doc.id, ...(doc.data() as Omit<T, 'id'>) })) as T[];
}

export async function loadUsers() {
  const users = await loadCollection<DashboardUser>('users');
  return users.sort((left, right) => new Date(right.createdAt || 0).getTime() - new Date(left.createdAt || 0).getTime());
}

export async function loadPredictions() {
  const predictions = await loadCollection<DashboardPrediction>('predictions');

  return predictions.sort(
    (left, right) => new Date(right.timestamp || 0).getTime() - new Date(left.timestamp || 0).getTime()
  );
}

export async function submitImageRequest(
  baseUrl: string,
  path: '/image/predict' | '/image/quality-check' | '/predict' | '/quality-check',
  asset: ImagePicker.ImagePickerAsset
) {
  const formData = new FormData();

  if (Platform.OS === 'web') {
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    formData.append('file', blob, asset.fileName || 'wound.jpg');
  } else {
    formData.append('file', {
      uri: asset.uri,
      name: asset.fileName || 'wound.jpg',
      type: asset.mimeType || 'image/jpeg',
    } as any);
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    body: formData,
  });

  const rawText = await response.text();
  let payload: any = rawText;

  try {
    payload = rawText ? JSON.parse(rawText) : null;
  } catch {
    payload = rawText;
  }

  if (!response.ok) {
    const errorMessage =
      payload?.error || payload?.detail || payload?.message || rawText || `Request failed (${response.status})`;
    throw new Error(errorMessage);
  }

  return payload;
}