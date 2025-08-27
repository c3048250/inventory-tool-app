/**
 * LoginScreen
 * -----------
 * Purpose:
 *   Role-aware sign-in screen for the inventory/projects application.
 *   Users must first pick a role, then provide email/password to authenticate.
 *
 * Key Behaviours:
 *   - Role preselection: login requires a selected role (Admin/ProjectManager/Manager/Secretary).
 *   - Credentials: email + password; submit is disabled until both are non-empty and a role is chosen.
 *   - Password visibility toggle (Show/Hide).
 *   - Busy state while awaiting login() Promise; error banner on failures.
 *   - Brand header with gradient (supports Expo or RN LinearGradient; gracefully falls back).
 *
 * External Contracts:
 *   - useAuth():
 *        login({ email: string, password: string, expectedRole: ROLES[key] }): Promise<void>
 *      Expected to throw on failure (error.message displayed).
 *   - ROLES: enum-like object used to map tile selections to auth role identifiers.
 *   - ScreenWrapper: layout component (safe-area, padding, etc.). (Note: import path is 'ScrreenWrapperr'—verify spelling)
 *
 * Visual/UX:
 *   - Gradient brand header with LOGO or monogram fallback (BBS).
 *   - Role tiles (two-per-row) with selected styling.
 *   - Clear error feedback and demo note for first-run credentials.
 *
 * Security Notes:
 *   - Avoid hard-coding production credentials.
 *   - Consider rate limiting / lockouts in the Auth provider.
 *   - Sanitize/validate email on the server; use HTTPS for transport.
 */

import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Image,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../context/role";
import ScreenWrapper from "../components/ScrreenWrapperr"; 


// Gradient fallback: prefer Expo; fall back to RN LinearGradient; else plain View
let LinearGradientFallback = View;
try {
  LinearGradientFallback = require("expo-linear-gradient").LinearGradient;
} catch (e) {
  try {
    LinearGradientFallback = require("react-native-linear-gradient").default;
  } catch (e2) {
    // no-op: use View as final fallback
  }
}

// Branding
const LOGO = null;                 
const APP_NAME = "Bliz Building Supplies";
const MONOGRAM = "BBS";

// Role tiles config (label displayed; key used for auth payload)
const ROLE_TILES = [
  { key: ROLES.Admin,           label: "Admin" },
  { key: ROLES.ProjectManager,  label: "Project Manager" },
  { key: ROLES.Manager,         label: "Manager" },
  { key: ROLES.Secretary,       label: "Secretary" },
];

// Small presentational tile for role selection
function RoleTile({ label, selected, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={[
        styles.roleTile,
        selected ? styles.roleTileSelected : styles.roleTileDefault,
      ]}
    >
      <Text style={[styles.roleText, selected && { color: "#fff" }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function LoginScreen() {
  const { login } = useAuth();

  // Local state
  const [selectedRole, setSelectedRole] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);

  // Form validity
  const canSubmit = useMemo(
    () => !!selectedRole && email.trim().length > 0 && password.trim().length > 0,
    [selectedRole, email, password]
  );

  // Submit handler
  async function handleLogin() {
    setError("");
    if (!selectedRole) {
      setError("Please choose your role to continue.");
      return;
    }
    setBusy(true);
    try {
      await login({ email, password, expectedRole: selectedRole });
    } catch (e) {
      setError(e?.message || "Login failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScreenWrapper>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={80}
        >
          <View style={styles.container}>
            {/* Brand Header (gradient with logo/monogram) */}
            <LinearGradientFallback
              colors={["#0F62FE", "#6E8BFF", "#A0B6FF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientHeader}
            >
              <View style={styles.brandRow}>
                {LOGO ? (
                  <Image source={LOGO} style={styles.logo} resizeMode="contain" />
                ) : (
                  <View style={styles.logoCircle}>
                    <Text style={styles.logoText}>{MONOGRAM}</Text>
                  </View>
                )}
                <View style={{ marginLeft: 12 }}>
                  <Text style={styles.brandName}>{APP_NAME}</Text>
                  <Text style={styles.brandTag}>
                    Inventory & Projects, beautifully organized
                  </Text>
                </View>
              </View>
            </LinearGradientFallback>

            {/* Auth Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Sign in</Text>
              <Text style={styles.cardSub}>Select your role, then enter your credentials.</Text>

              {/* Role Selection */}
              <View style={styles.rolesRow}>
                {ROLE_TILES.map((r) => (
                  <RoleTile
                    key={r.key}
                    label={r.label}
                    selected={selectedRole === r.key}
                    onPress={() => setSelectedRole(r.key)}
                  />
                ))}
              </View>

              {/* Email */}
              <Text style={styles.label}>Email</Text>
              <TextInput
                placeholder="e.g., admin@local"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                style={styles.input}
                placeholderTextColor="#9AA1A9"
              />

              {/* Password + toggle */}
              <Text style={styles.label}>Password</Text>
              <View style={styles.pwRow}>
                <TextInput
                  placeholder="••••••••"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPw}
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholderTextColor="#9AA1A9"
                />
                <TouchableOpacity onPress={() => setShowPw((s) => !s)} style={styles.pwToggle}>
                  <Text style={{ fontWeight: "700", color: "#0F62FE" }}>
                    {showPw ? "Hide" : "Show"}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Error feedback */}
              {!!error && <Text style={styles.error}>{error}</Text>}

              {/* Submit */}
              <TouchableOpacity
                onPress={handleLogin}
                disabled={!canSubmit || busy}
                style={[styles.submitBtn, (!canSubmit || busy) && { backgroundColor: "#9bbcff" }]}
                activeOpacity={0.9}
              >
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Sign In</Text>}
              </TouchableOpacity>

              {/* Demo helper */}
              <Text style={styles.helper}>
                First run (seeded): Admin → email: admin@local, password: admin123
              </Text>

              {/* Footer links */}
              <View style={styles.footerRow}>
                <TouchableOpacity>
                  <Text style={styles.footerLink}>Forgot password?</Text>
                </TouchableOpacity>
                <Text style={{ color: "#9AA1A9" }}>·</Text>
                <TouchableOpacity>
                  <Text style={styles.footerLink}>Need help?</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Footer credit */}
            <Text style={styles.credit}>© {new Date().getFullYear()} {APP_NAME}</Text>
            <Text style={styles.credit}>dissertation</Text>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  // Layout
  safe: { flex: 1, backgroundColor: "#F5F7FB" },
  container: { flex: 1, alignItems: "center", padding: 16 },

  // Header (brand)
  gradientHeader: {
    width: "100%",
    borderRadius: 20,
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  brandRow: { flexDirection: "row", alignItems: "center" },
  logoCircle: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
  },
  logoText: { color: "#0F62FE", fontWeight: "900", fontSize: 24, letterSpacing: 1 },
  brandName: { fontSize: 22, fontWeight: "900", color: "#111827" },
  brandTag: { color: "#374151", marginTop: 2 },

  // Auth card
  card: {
    width: "100%", maxWidth: 520, backgroundColor: "#fff",
    borderRadius: 16, padding: 16, marginTop: 4,
    shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  cardTitle: { fontSize: 18, fontWeight: "800", marginBottom: 4, color: "#111827" },
  cardSub: { color: "#6B7280", marginBottom: 10 },

  // Roles
  rolesRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  roleTile: {
    paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1,
    minWidth: "47%", alignItems: "center", justifyContent: "center", marginBottom: 8,
  },
  roleTileDefault: { backgroundColor: "#fff", borderColor: "#E5E7EB" },
  roleTileSelected: { backgroundColor: "#0F62FE", borderColor: "#0F62FE" },
  roleText: { fontWeight: "800", color: "#0B1220" },

  // Inputs
  label: { marginBottom: 6, fontWeight: "700", color: "#0B1220" },
  input: {
    borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 12,
    padding: 12, backgroundColor: "#fff", marginBottom: 12, color: "#0B1220",
  },
  pwRow: { flexDirection: "row", alignItems: "center", marginBottom: 12, gap: 8 },
  pwToggle: {
    paddingHorizontal: 12, height: 48, borderRadius: 12, borderWidth: 1, borderColor: "#0F62FE",
    alignItems: "center", justifyContent: "center",
  },

  // Submit
  submitBtn: { backgroundColor: "#0F62FE", paddingVertical: 14, borderRadius: 12, alignItems: "center", marginTop: 4 },
  submitText: { color: "#fff", fontWeight: "800" },

  // Feedback
  error: { color: "#DC2626", marginBottom: 8, fontWeight: "600" },
  helper: { marginTop: 10, fontSize: 12, color: "#6B7280" },

  // Footer
  footerRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 },
  footerLink: { color: "#0F62FE", fontWeight: "700" },

  credit: { marginTop: 18, color: "#9AA1A9", fontSize: 12 },
});
