import AsyncStorage from "@react-native-async-storage/async-storage";
const USERS_KEY = "inventory.users";
const SESSION_KEY = "inventory.auth";

const loadUsers = async () => JSON.parse((await AsyncStorage.getItem(USERS_KEY)) || "[]");
const saveUsers = users => AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));

async function seedIfEmpty() {
  const users = await loadUsers();
  if (users.length === 0) {
    await saveUsers([{
      id: "u1", name: "Local Admin", email: "admin@local",
      password: "admin123", role: "Admin", active: true
    }]);
  }
}

export async function initAuthStore() { await seedIfEmpty(); }

export async function authenticate({ email, password, expectedRole }) {
  await seedIfEmpty();
  const users = await loadUsers();

  const u = users.find(x =>
    x.active !== false &&
    x.email.toLowerCase() === String(email).toLowerCase() &&
    x.password === String(password)
  );

  if (!u) throw new Error("Invalid email/password or inactive user.");
  if (expectedRole && u.role !== expectedRole) {
    throw new Error(`Role mismatch. This account is registered as ${u.role}.`);
  }

  const session = { token: `local.${u.id}`, user: { id: u.id, name: u.name, email: u.email, role: u.role } };
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function getSession() {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function clearSession() { await AsyncStorage.removeItem(SESSION_KEY); }

export async function createUser({ name, email, password, role }) {
  const users = await loadUsers();
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase()))
    throw new Error("Email already exists.");
  const user = { id: `u${Date.now()}`, name, email, password, role, active: true };
  users.push(user); await saveUsers(users); return user;
}

export async function setUserActive(userId, active) {
  const users = await loadUsers();
  const i = users.findIndex(u => u.id === userId);
  if (i < 0) throw new Error("User not found.");
  users[i].active = !!active; await saveUsers(users); return users[i];
}

export async function changePassword(userId, newPassword) {
  const users = await loadUsers();
  const i = users.findIndex(u => u.id === userId);
  if (i < 0) throw new Error("User not found.");
  users[i].password = String(newPassword); await saveUsers(users); return true;
}

export async function listUsers() { return loadUsers(); }
