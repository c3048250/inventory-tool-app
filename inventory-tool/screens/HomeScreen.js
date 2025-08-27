/**
 * HomeScreen
 * ----------
 * Purpose:
 *   Inventory dashboard landing screen. Presents quick stats (materials, low stock,
 *   dispatches, inventory value, revenue), shortcuts to core flows, and role-gated admin actions.
 *
 * Scope & Projects:
 *   - Screen operates in either global scope or an active project scope.
 *   - Active project is fetched via `getActiveProject()`; its `projectId` (if present)
 *     is passed to storage reads so stats reflect the current scope.
 *
 * Data Sources (contracts):
 *   - Storage: getData(projectId | null, key) -> Promise<any[] | undefined>
 *       keys used: 'materials', 'dispatches'
 *     Materials record shape (assumed):
 *       { quantity:number, reorder_level:number, unit_cost:number }
 *     Dispatch record shape (assumed):
 *       { quantity:number, selling_price:number, revenue?:number }
 *     Revenue calculation:
 *       - If `dispatch.revenue` is set, use it; otherwise `quantity * selling_price`.
 *
 * Auth & Access:
 *   - useAuth() provides:
 *       - session?.user?.role (string)
 *       - canOpen(routeName) -> boolean (route-level permission check)
 *       - logout() -> void
 *   - The “Switch” project control is shown only for ALLOWED_ROLES (Admin, ProjectManager).
 *   - Tiles are enabled/disabled via canOpen(routeName).
 *
 * Navigation:
 *   - Header adds a Logout button (right).
 *   - Tiles navigate to named routes; ensure the navigator defines:
 *       'Projects', 'AddMaterial', 'Receive', 'Dispatch',
 *       'Report', 'Profitloss', 'InventoryLog', 'Materials',
 *       'CreateUser', 'BackupRestore', 'ChangePassword'
 *
 * Rendering & UX:
 *   - “Quick Stats” card shows: total materials, low stock count, total dispatches,
 *     inventory value, revenue (all computed for current scope).
 *   - Sections group primary actions, analysis/logs, and admin/account.
 *
 * Performance & Refresh:
 *   - useFocusEffect: reloads data whenever the screen gains focus or the active project changes.
 *   - Currency formatting with Naira symbol; falls back gracefully if locale formatting fails.
 *
 * Notes:
 *   - If you rename route names, update Tile `to` targets accordingly.
 *   - If your data model evolves, update the reducers in `load()` (revenue/inventory value/low stock).
 */

import React, { useState, useCallback, useLayoutEffect, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { getDataP as getData } from "../utils/projectStorage";
import { useAuth } from "../context/AuthContext";
import { getActiveProject } from "../utils/project";

// Roles that can switch active projects from the banner
const ALLOWED_ROLES = ["Admin", "ProjectManager"];

export default function HomeScreen() {
  const navigation = useNavigation();

  // Dashboard state
  const [materials, setMaterials] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [totals, setTotals] = useState({ revenue: 0, lowStock: 0, inventoryValue: 0 });

  // Auth context: permissions + session
  const { logout, canOpen, session } = useAuth();

  // Active project (null means global scope)
  const [activeProject, setActiveProject] = useState(null);
  const scopeId = activeProject?.projectId || null;

  /**
   * load(pid)
   * ---------
   * Loads materials and dispatches for a project/global scope,
   * computes revenue, low-stock count, and inventory value.
   */
  const load = useCallback(async (pid) => {
    // Read lists (empty array if undefined)
    const mats = (await getData(pid, "materials")) || [];
    const disps = (await getData(pid, "dispatches")) || [];

    // Revenue: prefer explicit dispatch.revenue; else qty * selling_price
    const revenue = disps.reduce((s, d) => {
      const qty = Number(d.quantity || 0);
      const price = Number(d.selling_price || 0);
      const explicit = d.revenue != null ? Number(d.revenue) : qty * price;
      return s + (isNaN(explicit) ? 0 : explicit);
    }, 0);

    // Low stock: quantity <= reorder_level
    const lowStock = mats.filter(
      (m) => Number(m.quantity || 0) <= Number(m.reorder_level || 0)
    ).length;

    // Inventory value: sum(quantity * unit_cost)
    const inventoryValue = mats.reduce(
      (s, m) => s + Number(m.quantity || 0) * Number(m.unit_cost || 0),
      0
    );

    setMaterials(mats);
    setDispatches(disps);
    setTotals({ revenue, lowStock, inventoryValue });
  }, []);

  // Fetch the active project at mount
  useEffect(() => {
    (async () => {
      const ap = await getActiveProject();
      setActiveProject(ap || null);
    })();
  }, []);

  // Refresh whenever screen focuses or scope changes
  useFocusEffect(
    useCallback(() => {
      load(scopeId);
    }, [load, scopeId])
  );

  // Header: title + logout action
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      ),
      title: "Inventory Dashboard",
    });
  }, [navigation, logout]);

  // Utility: format currency as NGN (fallback if locale not available)
  const currency = (n) => {
    const num = Number(n) || 0;
    try { return `₦${num.toLocaleString()}`; } catch { return `₦${num}`; }
  };

  /**
   * Tile
   * ----
   * Small action card that navigates to `to` when permitted by canOpen().
   * `variant`: 'primary' (filled) | 'outline' (stroked)
   */
  const Tile = ({ title, to, variant = "primary" }) => {
    const enabled = canOpen(to);
    const style =
      variant === "primary"
        ? [styles.tile, styles.tilePrimary, !enabled && styles.tileDisabled]
        : [styles.tile, styles.tileOutline, !enabled && styles.tileDisabled];

    const textStyle =
      variant === "primary"
        ? [styles.tileText, { color: "#fff" }]
        : [styles.tileText, { color: "#0F62FE" }];

    return (
      <TouchableOpacity
        onPress={() => enabled && navigation.navigate(to)}
        disabled={!enabled}
        style={style}
      >
        <Text style={textStyle}>{title}</Text>
      </TouchableOpacity>
    );
  };

  /**
   * Section
   * -------
   * Simple titled block wrapper.
   */
  const Section = ({ title, children }) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Active Project Banner */}
      <View style={styles.projectBanner}>
        <Text style={styles.projectLabel}>Active Project:</Text>
        <Text style={styles.projectName}>
          {activeProject
            ? `${activeProject.projectName} (${activeProject.clientName})`
            : "— none selected —"}
        </Text>

        {/* Project switching is role-gated */}
        {ALLOWED_ROLES.includes(session?.user?.role) && (
          <TouchableOpacity onPress={() => navigation.navigate("Projects")}>
            <Text style={styles.switchText}>Switch</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Quick Stats */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick Stats</Text>

        <View style={styles.statsRow}>
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Total Materials</Text>
            <Text style={styles.statValue}>{materials.length}</Text>
          </View>

          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Low Stock</Text>
            <Text style={[styles.statValue, { color: "#D90429" }]}>{totals.lowStock}</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Total Dispatches</Text>
            <Text style={styles.statValue}>{dispatches.length}</Text>
          </View>

          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Inventory Value</Text>
            <Text style={styles.statValue}>{currency(totals.inventoryValue)}</Text>
          </View>
        </View>

        <Text style={[styles.statLabel, { marginTop: 6 }]}>Revenue</Text>
        <Text style={[styles.statValue, { fontSize: 18 }]}>{currency(totals.revenue)}</Text>
      </View>

      {/* Quick Actions */}
      <Section title="Quick Actions">
        <View style={styles.grid}>
          <Tile title="Add Material"      to="AddMaterial" />
          <Tile title="Receive Material"  to="Receive" />
          <Tile title="Dispatch Material" to="Dispatch" />
        </View>
      </Section>

      {/* Analysis & Logs */}
      <Section title="Analysis & Logs">
        <View style={styles.grid}>
          <Tile title="Reports"        to="Report"       variant="outline" />
          <Tile title="Profit & Loss"  to="Profitloss"   variant="outline" />
          <Tile title="View all Stock" to="InventoryLog" variant="outline" />
          <Tile title="Search & Edit"  to="Materials"    variant="outline" />
        </View>
      </Section>

      {/* Administration (role-gated buttons render only when allowed) */}
      {(canOpen("CreateUser") || canOpen("BackupRestore")) && (
        <Section title="Administration">
          <View style={styles.grid}>
            {canOpen("CreateUser") && <Tile title="Create User" to="CreateUser" />}
            {canOpen("BackupRestore") && <Tile title="Backup / Restore" to="BackupRestore" />}
          </View>
        </Section>
      )}

      {/* Account */}
      {canOpen("ChangePassword") && (
        <Section title="Account">
          <View style={styles.grid}>
            <Tile title="Change Password" to="ChangePassword" variant="outline" />
            <TouchableOpacity onPress={logout} style={[styles.tile, styles.tileDanger]}>
              <Text style={[styles.tileText, { color: "#fff" }]}>Logout</Text>
            </TouchableOpacity>
          </View>
        </Section>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 28 },

  // Project banner
  projectBanner: {
    backgroundColor: "#f1f5f9",
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  projectLabel: { fontWeight: "600", color: "#374151" },
  projectName: { flex: 1, marginHorizontal: 8, fontWeight: "700", color: "#111827" },
  switchText: { color: "#0F62FE", fontWeight: "700" },

  // Card
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    marginBottom: 16,
  },
  cardTitle: { fontSize: 16, fontWeight: "800", marginBottom: 8 },

  // Stats
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 6 },
  statCell: { flex: 1, backgroundColor: "#F8FAFC", borderRadius: 12, padding: 12 },
  statLabel: { fontSize: 12, color: "#6B7280" },
  statValue: { fontSize: 16, fontWeight: "800", color: "#111827", marginTop: 2 },

  // Sections
  section: { marginTop: 12 },
  sectionTitle: { fontSize: 14, fontWeight: "800", marginBottom: 8, color: "#111827" },

  // Tiles
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  tile: {
    width: "48%",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 56,
  },
  tilePrimary: { backgroundColor: "#0F62FE" },
  tileOutline: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#0F62FE" },
  tileDanger: { backgroundColor: "#D90429", width: "48%" },
  tileDisabled: { opacity: 0.45 },
  tileText: { fontWeight: "700" },

  // Header action
  logoutBtn: {
    backgroundColor: "#d9534f",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 10,
  },
  logoutText: { color: "#fff", fontWeight: "700" },
});
