import React, { useEffect, useMemo, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ActivityIndicator,
  FlatList, Alert, Switch
} from "react-native";

import { ROLES } from "../context/role";
import {
  createUser, listUsers, setUserActive, changePassword
} from "../api/authLocal";
import { useAuth } from "../context/AuthContext";

const roleOptions = Object.values(ROLES);

function Field({ label, children }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ marginBottom: 6, fontWeight: "600" }}>{label}</Text>
      {children}
    </View>
  );
}

function PrimaryButton({ title, onPress, disabled, busy }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || busy}
      style={{
        backgroundColor: disabled ? "#9bbcff" : "#1E90FF",
        padding: 14,
        borderRadius: 12,
        alignItems: "center",
        marginTop: 6,
      }}
    >
      {busy ? <ActivityIndicator /> : <Text style={{ color: "#fff", fontWeight: "700" }}>{title}</Text>}
    </TouchableOpacity>
  );
}

function RolePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <TouchableOpacity
        onPress={() => setOpen(s => !s)}
        style={{ borderWidth: 1, borderRadius: 10, padding: 12 }}
      >
        <Text>{value || "Select role"}</Text>
      </TouchableOpacity>
      {open && (
        <View style={{ borderWidth: 1, borderRadius: 10, marginTop: 8, overflow: "hidden" }}>
          {roleOptions.map(r => (
            <TouchableOpacity
              key={r}
              onPress={() => { onChange(r); setOpen(false); }}
              style={{ padding: 12, backgroundColor: value === r ? "#eef4ff" : "white" }}
            >
              <Text>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

export default function CreateUserScreen() {
  const { session } = useAuth();
  const isAdmin = session?.user?.role === ROLES.Admin;

  // Create form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // default role so submit isn't blocked by an empty selection
  const [role, setRole] = useState(ROLES.Secretary);
  const [creating, setCreating] = useState(false);

  // Users state
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Inline password updates per user id
  const [pwInputs, setPwInputs] = useState({}); // { [userId]: "newpass" }
  const [busyUser, setBusyUser] = useState(null); // userId while toggling/changing

  // Relaxed email check so admin@local passes
  const emailValid = useMemo(() => email.trim().length > 0, [email]);
  const canSubmit = !!(name.trim() && emailValid && password && role);

  async function refresh() {
    setLoading(true);
    try {
      const data = (await listUsers()) || [];
      data.sort((a, b) => {
        if (a.role === ROLES.Admin && b.role !== ROLES.Admin) return -1;
        if (b.role === ROLES.Admin && a.role !== ROLES.Admin) return 1;
        if (!!b.active === !!a.active) return (a.name || "").localeCompare(b.name || "");
        return (b.active ? 1 : 0) - (a.active ? 1 : 0);
      });
      setUsers(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  async function handleCreate() {
    if (!isAdmin) {
      Alert.alert("Permission denied", "Only Admin can create users.");
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) return Alert.alert("Validation", "Full name is required.");
    if (!trimmedEmail) return Alert.alert("Validation", "Email is required.");
    if (!password) return Alert.alert("Validation", "Temporary password is required.");
    if (!roleOptions.includes(role)) return Alert.alert("Validation", "Choose a valid role.");

    try {
      setCreating(true);

      // Prevent duplicates by email (case-insensitive)
      const existing = (await listUsers()) || [];
      const dup = existing.find(
        u => (u.email || "").toLowerCase() === trimmedEmail.toLowerCase()
      );
      if (dup) {
        Alert.alert("Duplicate", "A user with this email already exists.");
        return;
      }

      // Most local auth stores expect an 'active' flag on creation
      const created = await createUser({
        name: trimmedName,
        email: trimmedEmail,
        password,
        role,
        active: true,
      });

      if (!created || !created.id) {
        throw new Error("Create returned no user id. Check authLocal.createUser implementation.");
      }

      // Clear form and refresh list
      setName("");
      setEmail("");
      setPassword("");
      // keep role as-is or reset — your call:
      // setRole(ROLES.Secretary);

      await refresh();
      Alert.alert("Success", "User created.");
    } catch (e) {
      console.log("Create user error:", e);
      Alert.alert("Error", e?.message || "Failed to create user. Check your auth store.");
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(u) {
    if (!isAdmin) { Alert.alert("Permission denied", "Only Admin can change user status."); return; }
    if (u.role === ROLES.Admin) { Alert.alert("Blocked", "You cannot deactivate the Admin account."); return; }
    try {
      setBusyUser(u.id);
      await setUserActive(u.id, !u.active);
      await refresh();
    } catch (e) {
      Alert.alert("Error", e?.message || "Failed to update user.");
    } finally {
      setBusyUser(null);
    }
  }

  async function applyPassword(u) {
    if (!isAdmin && session?.user?.id !== u.id) {
      Alert.alert("Permission denied", "You can only change your own password."); return;
    }
    const newPass = (pwInputs[u.id] || "").trim();
    if (!newPass) { Alert.alert("Validation", "Enter a new password."); return; }
    try {
      setBusyUser(u.id);
      await changePassword(u.id, newPass);
      setPwInputs(prev => ({ ...prev, [u.id]: "" }));
      Alert.alert("Success", "Password updated.");
    } catch (e) {
      Alert.alert("Error", e?.message || "Failed to change password.");
    } finally {
      setBusyUser(null);
    }
  }

  const renderUser = ({ item: u }) => (
    <View
      style={{
        borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12,
        backgroundColor: u.active ? "white" : "#f7f7f7"
      }}
    >
      <Text style={{ fontWeight: "700", fontSize: 16 }}>{u.name}</Text>
      <Text>{u.email}</Text>
      <Text style={{ marginBottom: 8 }}>Role: {u.role}</Text>

      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
        <Text style={{ marginRight: 8 }}>Active</Text>
        {busyUser === u.id
          ? <ActivityIndicator />
          : <Switch value={!!u.active} onValueChange={() => toggleActive(u)} />
        }
      </View>

      <Text style={{ fontWeight: "600", marginBottom: 6 }}>Change Password</Text>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <TextInput
          placeholder="New password"
          secureTextEntry
          value={pwInputs[u.id] || ""}
          onChangeText={(t) => setPwInputs(prev => ({ ...prev, [u.id]: t }))}
          style={{ flex: 1, borderWidth: 1, borderRadius: 10, padding: 10, marginRight: 8 }}
        />
        <TouchableOpacity
          onPress={() => applyPassword(u)}
          disabled={busyUser === u.id || !(pwInputs[u.id] || "").trim()}
          style={{
            backgroundColor: busyUser === u.id ? "#9bbcff" : "#1E90FF",
            paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10
          }}
        >
          {busyUser === u.id
            ? <ActivityIndicator />
            : <Text style={{ color: "#fff", fontWeight: "700" }}>Save</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );

  // One vertical scroller: header form + user list
  return (
    <FlatList
      data={users}
      keyExtractor={(u) => String(u.id)}
      renderItem={renderUser}
      ListHeaderComponent={
        <View style={{ padding: 16, paddingBottom: 8 }}>
          <Text style={{ fontSize: 20, fontWeight: "800", marginBottom: 12 }}>Create User (Offline)</Text>

          <Field label="Full name">
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Jane Doe"
              style={{ borderWidth: 1, borderRadius: 10, padding: 12 }}
            />
          </Field>

          <Field label="Email">
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="e.g., jane@local"
              style={{ borderWidth: 1, borderRadius: 10, padding: 12 }}
            />
          </Field>

          <Field label="Temporary password">
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Set a starting password"
              style={{ borderWidth: 1, borderRadius: 10, padding: 12 }}
            />
          </Field>

          <Field label="Role">
            <RolePicker value={role} onChange={setRole} />
          </Field>

          <PrimaryButton
            title="Create User"
            onPress={handleCreate}
            disabled={!canSubmit}
            busy={creating}
          />

          <Text style={{ fontSize: 18, fontWeight: "800", marginVertical: 16 }}>All Users</Text>
          {loading && <ActivityIndicator style={{ marginBottom: 12 }} />}
        </View>
      }
      ListEmptyComponent={
        !loading ? <Text style={{ paddingHorizontal: 16 }}>No users found.</Text> : null
      }
      contentContainerStyle={{ paddingBottom: 24 }}
      keyboardShouldPersistTaps="handled"
    />
  );
}
