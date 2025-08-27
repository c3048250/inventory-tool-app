// utils/scopedStorage.js
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Key format:
 * - Global:  <key>:global
 * - Project: <key>:project:<projectId>
 */
function keyFor(projectId, key) {
  return projectId ? `${key}:project:${projectId}` : `${key}:global`;
}

export async function getDataP(projectId, key) {
  try {
    const raw = await AsyncStorage.getItem(keyFor(projectId, key));
    const parsed = raw ? JSON.parse(raw) : null;

    // Backward compatibility for legacy global keys (without suffix):
    if (!projectId && (parsed == null)) {
      const legacy = await AsyncStorage.getItem(key); // e.g. 'materials'
      return legacy ? JSON.parse(legacy) : null;
    }

    return parsed;
  } catch (e) {
    console.error('getDataP error', e);
    return null;
  }
}

export async function saveDataP(projectId, key, value) {
  try {
    await AsyncStorage.setItem(keyFor(projectId, key), JSON.stringify(value));
  } catch (e) {
    console.error('saveDataP error', e);
  }
}
