import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { getData, saveData } from "../utils/storage";

export default function CreateProjectScreen({ navigation }) {
  const [name, setName] = useState("");
  const [client, setClient] = useState("");
  const [budget, setBudget] = useState("");
  const [start, setStart] = useState("");

  const saveProject = async () => {
    if (!name.trim() || !client.trim()) {
      return Alert.alert("Missing", "Project name and client are required.");
    }
    const list = (await getData("projects")) || [];
    list.push({
      id: Date.now(),
      name: name.trim(),
      client: client.trim(),
      budget: Number(budget || 0),
      start_date: start.trim(),
    });
    await saveData("projects", list);
    Alert.alert("Saved", "Project created.");
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Project</Text>

      <Text style={styles.label}>Project Name</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Site A Foundation" />

      <Text style={styles.label}>Client</Text>
      <TextInput style={styles.input} value={client} onChangeText={setClient} placeholder="Client name" />

      <Text style={styles.label}>Budget (₦)</Text>
      <TextInput style={styles.input} value={budget} onChangeText={setBudget} keyboardType="numeric" placeholder="e.g. 5000000" />

      <Text style={styles.label}>Start Date (YYYY-MM-DD)</Text>
      <TextInput style={styles.input} value={start} onChangeText={setStart} placeholder="YYYY-MM-DD" />

      <TouchableOpacity style={styles.btn} onPress={saveProject}>
        <Text style={{ color: "#fff", fontWeight: "700" }}>Save Project</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16 },
  title: { fontSize: 20, fontWeight: "800", marginBottom: 12 },
  label: { marginTop: 10, marginBottom: 6, fontWeight: "600" },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 10 },
  btn: { backgroundColor: "#0F62FE", marginTop: 16, padding: 14, borderRadius: 10, alignItems: "center" },
});
