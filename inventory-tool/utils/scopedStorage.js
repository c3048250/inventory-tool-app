// utils/scopedStorage.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getActiveProjectId } from './project';

function k(base, projectId) {
  return projectId ? `${base}_${projectId}` : base;
}

export async function getDataP(baseKey) {
  const pid = await getActiveProjectId();
  const raw = await AsyncStorage.getItem(k(baseKey, pid));
  return raw ? JSON.parse(raw) : [];
}

export async function saveDataP(baseKey, value) {
  const pid = await getActiveProjectId();
  const key = k(baseKey, pid);
  await AsyncStorage.setItem(key, JSON.stringify(value));
}
