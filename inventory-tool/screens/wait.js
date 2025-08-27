// screens/HomeScreen.js
import React, { useState, useCallback, useLayoutEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, Button, ScrollView } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import BackupRestoreButton from "../components/BackupRestoreButton";
import { getData } from "../utils/storage";
import { useAuth } from "../context/AuthContext";
import { useNavigation } from "@react-navigation/native";

export default function HomeScreen({ navigation }) {
  const nav = useNavigation();
  const [materials, setMaterials] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [totals, setTotals] = useState({ revenue: 0, lowStock: 0, inventoryValue: 0 });
  const { logout, session, canOpen } = useAuth();

  const load = useCallback(async () => {
    const mats = (await getData("materials")) || [];
    const disps = (await getData("dispatches")) || [];

    const revenue = disps.reduce((s, d) => {
      const qty = Number(d.quantity || 0);
      const price = Number(d.selling_price || 0);
      const explicit = d.revenue != null ? Number(d.revenue) : qty * price;
      return s + (isNaN(explicit) ? 0 : explicit);
    }, 0);

    const lowStock = mats.filter(m => Number(m.quantity || 0) <= Number(m.reorder_level || 0)).length;
    const inventoryValue = mats.reduce((s, m) => s + Number(m.quantity || 0) * Number(m.unit_cost || 0), 0);

    setMaterials(mats);
    setDispatches(disps);
    setTotals({ revenue, lowStock, inventoryValue });
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));


   useLayoutEffect(() => {
    nav.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={logout}
          style={{
            backgroundColor: "#d9534f", 
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 6,
            marginRight: 10,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "700" }}>Logout</Text>
        </TouchableOpacity>
      ),
    });
  }, [nav, logout]);

  const currency = (n) => {
    const num = Number(n) || 0;
    try { return `₦${num.toLocaleString()}`; } catch { return `₦${num}`; }
  };

  function Tile ({ title, onPress, disabled=false, variant="primary" }) {
    const style =
      variant == "primary"
      ? [styles.tile, styles.tilePrimary, disabled && styles.tileDisabled]
      : [styles.tile, styles.tileOutline, disabled && styles.tileDisabled];

    const textStyle = 
      variant == "primary"
      ? [styles.tileText, { color: "#fff" }]
      : [styles.tileText, { color: "#0f62fe"}];
      
      return (
        <TouchableOpacity onPress={onPress} disabled={disabled} style={style}>
      <Text style={textStyle}>{title}</Text>
    </TouchableOpacity>
      );
  }


  function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Header title sits in navigator. Duplicate title here for page context */}
      <Text style={styles.pageTitle}>Inventory Dashboard</Text>

      {/* Quick Stats */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick Stats</Text>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Total Materials</Text>
            <Text style={styles.statValue}>6</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Low Stock</Text>
            <Text style={[styles.statValue, { color: "#D90429" }]}>5</Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Total Dispatches</Text>
            <Text style={styles.statValue}>2</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Inventory Value</Text>
            <Text style={styles.statValue}>₦576,100</Text>
          </View>
        </View>
      </View>

      {/* Primary Actions (most frequent) */}
      <Section title="Quick Actions">
        <View style={styles.grid}>
          <Tile
            title="Add Material"
            onPress={() => navigation.navigate("AddMaterial")}
            disabled={!canOpen("AddMaterial")}
          />
          <Tile
            title="Receive Material"
            onPress={() => navigation.navigate("ReceiveMaterial")}
            disabled={!canOpen("ReceiveMaterial")}
          />
          <Tile
            title="Dispatch Material"
            onPress={() => navigation.navigate("Dispatch")}
            disabled={!canOpen("Dispatch")}
          />
          <Tile
            title="View All Stock"
            onPress={() => navigation.navigate("MaterialList")}
            disabled={!canOpen("MaterialList")}
          />
        </View>
      </Section>

      {/* Secondary (analysis & logs) */}
      <Section title="Analysis & Logs">
        <View style={styles.grid}>
          <Tile
            title="Reports"
            variant="outline"
            onPress={() => navigation.navigate("Report")}
            disabled={!canOpen("Report")}
          />
          <Tile
            title="Profit & Loss"
            variant="outline"
            onPress={() => navigation.navigate("ProfitLoss")}
            disabled={!canOpen("ProfitLoss")}
          />
          <Tile
            title="Inventory Log"
            variant="outline"
            onPress={() => navigation.navigate("InventoryLog")}
            disabled={!canOpen("InventoryLog")}
          />
          <Tile
            title="Search & Edit"
            variant="outline"
            onPress={() => navigation.navigate("MaterialList")}
            disabled={!canOpen("MaterialList")}
          />
        </View>
      </Section>

      {/* Admin only */}
      {canOpen("CreateUser") || canOpen("BackupRestore") ? (
        <Section title="Administration">
          <View style={styles.grid}>
            {canOpen("CreateUser") && (
              <Tile
                title="Create User"
                onPress={() => navigation.navigate("CreateUser")}
              />
            )}
            {canOpen("BackupRestore") && (
              <Tile
                title="Backup / Restore"
                onPress={() => navigation.navigate("BackupRestore")}
              />
            )}
          </View>
        </Section>
      ) : null}

      {/* Account */}
      {canOpen("ChangePassword") && (
        <Section title="Account">
          <View style={styles.grid}>
            <Tile
              title="Change Password"
              variant="outline"
              onPress={() => navigation.navigate("ChangePassword")}
            />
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
  pageTitle: { fontSize: 22, fontWeight: "800", marginBottom: 12, color: "#1F2937" },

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
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 6 },
  stat: { flex: 1, backgroundColor: "#F8FAFC", borderRadius: 12, padding: 12 },
  statLabel: { fontSize: 12, color: "#6B7280" },
  statValue: { fontSize: 16, fontWeight: "800", color: "#111827", marginTop: 2 },

  section: { marginTop: 12 },
  sectionTitle: { fontSize: 14, fontWeight: "800", marginBottom: 8, color: "#111827" },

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
  tileOutline: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#0F62FE",
  },
  tileDanger: { backgroundColor: "#D90429", width: "48%" },
  tileDisabled: { opacity: 0.45 },
  tileText: { fontWeight: "700" },
});
