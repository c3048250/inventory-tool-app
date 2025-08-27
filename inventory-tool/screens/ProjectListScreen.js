import React, { useCallback, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { getData } from "../utils/storage";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../context/role";

export default function ProjectListScreen() {
  const navigation = useNavigation();
  const { session } = useAuth();
  const role = session?.user?.role;
  const isPrivileged = role === ROLES.Admin || role === ROLES.ProjectManager;

  const [projects, setProjects] = useState([]);

  const load = useCallback(async () => {
    const list = (await getData("projects")) || [];
    setProjects(list);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Projects</Text>
        {isPrivileged && (
          <TouchableOpacity
            style={styles.createBtn}
            onPress={() => navigation.navigate("CreateProject")}
          >
            <Text style={{ color: "#fff", fontWeight: "700" }}>+ New Project</Text>
          </TouchableOpacity>
        )}
      </View>

      {projects.length === 0 ? (
        <Text style={{ color: "#666" }}>No projects yet.</Text>
      ) : (
        <FlatList
          data={projects}
          keyExtractor={(p) => String(p.id)}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>Client: {item.client}</Text>
              <Text style={styles.meta}>Budget: ₦{Number(item.budget || 0).toLocaleString()}</Text>
              <Text style={styles.meta}>Start: {item.start_date || "-"}</Text>
            </View>
          )}
          contentContainerStyle={{ paddingVertical: 8 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  title: { fontSize: 20, fontWeight: "800" },
  createBtn: { backgroundColor: "#0F62FE", paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8 },
  card: { borderWidth: 1, borderColor: "#eee", borderRadius: 12, padding: 12, marginBottom: 10, backgroundColor: "#fafafa" },
  name: { fontWeight: "800", fontSize: 16, marginBottom: 4 },
  meta: { color: "#555" },
});
