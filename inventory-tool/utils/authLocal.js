// utils/authLocal.js
import AsyncStorage from "@react-native-async-storage/async-storage";

const USERS_KEY = "inventory.users";
const SESSION_KEY = "inventory.auth";

const loadUsers = async () => JSON.parse((await AsyncStorage.getItem(USERS_KEY)) || "[]");
const saveUsers = async (users) => AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));

export async function initAuthStore() {
  const users = await loadUsers();
  if (!users.length) {
    await saveUsers([{
      id: "u1",
      name: "Local Admin",
      email: "admin@local",
      password: "admin123",
      role: "Admin",
      active: true
    }]);
  }
}

export async function authenticate({ email, password, expectedRole }) {
  const users = await loadUsers();
  const u = users.find(x =>
    x.active !== false &&
    x.email.toLowerCase() === String(email).toLowerCase() &&
    x.password === String(password)
  );
  if (!u) throw new Error("Invalid email/password or inactive user.");
  if (expectedRole && u.role !== expectedRole) {
    throw new Error(`Role mismatch. This account is ${u.role}.`);
  }
  const session = { token: `local.${u.id}`, user: { id: u.id, name: u.name, email: u.email, role: u.role } };
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function clearSession() {
  await AsyncStorage.removeItem(SESSION_KEY);
}

export async function getSession() {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}
