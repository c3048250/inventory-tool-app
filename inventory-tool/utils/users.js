// utils/users.js
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const USERS_KEY = 'users';
const SESSION_KEY = 'current_user';

// ultra-light hash (not cryptographically secure; fine for a demo)
const hash = (s = '') =>
  [...s].reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0).toString();

export async function getUsers() {
  const raw = await AsyncStorage.getItem(USERS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveUsers(users = []) {
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export async function ensureDefaultAdmin() {
  const users = await getUsers();
  if (users.length === 0) {
    users.push({
      id: Date.now(),
      username: 'admin',
      role: 'admin',
      // default password: admin123  (change after first login)
      passwordHash: hash('admin123'),
      active: true,
    });
    await saveUsers(users);
  }
}

export async function signIn(username, password) {
  const users = await getUsers();
  const u = users.find(
    (x) => x.username.trim().toLowerCase() === username.trim().toLowerCase()
  );
  if (!u) return { ok: false, error: 'User not found' };
  if (!u.active) return { ok: false, error: 'User is deactivated' };
  if (u.passwordHash !== hash(password)) return { ok: false, error: 'Invalid credentials' };

  // store a minimal session (id + role + username) in SecureStore
  const session = { id: u.id, role: u.role, username: u.username };
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

export async function signOut() {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

export async function getCurrentUser() {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function changePassword(userId, newPassword) {
  const users = await getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return false;
  users[idx].passwordHash = hash(newPassword);
  await saveUsers(users);
  return true;
}

export async function createUser({ username, password, role = 'staff' }) {
  const users = await getUsers();
  if (users.some((u) => u.username.trim().toLowerCase() === username.trim().toLowerCase())) {
    return { ok: false, error: 'Username already exists' };
  }
  const user = {
    id: Date.now(),
    username: username.trim(),
    role,
    passwordHash: hash(password),
    active: true,
  };
  users.push(user);
  await saveUsers(users);
  return { ok: true, user };
}
