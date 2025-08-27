import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { loadProjects, createProject, setActiveProject } from '../utils/project';

export default function ProjectsScreen() {
  const navigation = useNavigation();
  const [projects, setProjects] = useState([]);
  const [projectName, setProjectName] = useState('');
  const [clientName, setClientName] = useState('');

  const refresh = useCallback(async () => {
    setProjects(await loadProjects());
  }, []);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const onCreate = async () => {
    if (!projectName.trim() || !clientName.trim()) {
      return Alert.alert('Missing fields', 'Enter both Project Name and Client Name.');
    }
    await createProject({ projectName, clientName });
    setProjectName('');
    setClientName('');
    await refresh();
    Alert.alert('Created', 'Project created successfully.');
  };

  const onOpen = async (id) => {
    await setActiveProject(id);
    navigation.replace('Home'); // continue into dashboard with this active project
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => onOpen(item.id)}>
      <View style={styles.rowBetween}>
        <Text style={styles.name}>{item.projectName}</Text>
        <Text style={styles.small}>{new Date(item.createdAt).toLocaleDateString()}</Text>
      </View>
      <Text style={styles.client}>Client: {item.clientName}</Text>
      <Text style={styles.hint}>Tap to set active & open dashboard</Text>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        <Text style={styles.title}>Projects</Text>

        <View style={styles.form}>
          <Text style={styles.formTitle}>Create New Project</Text>
          <TextInput
            style={styles.input}
            placeholder="Project Name"
            value={projectName}
            onChangeText={setProjectName}
          />
          <TextInput
            style={styles.input}
            placeholder="Client Name"
            value={clientName}
            onChangeText={setClientName}
          />
          <TouchableOpacity style={styles.createBtn} onPress={onCreate}>
            <Text style={styles.createText}>Create Project</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={projects}
          keyExtractor={(it) => String(it.id)}
          renderItem={renderItem}
          contentContainerStyle={{ paddingVertical: 8 }}
          ListEmptyComponent={<Text style={styles.empty}>No projects yet. Create one above.</Text>}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '800', marginBottom: 8 },

  form: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  formTitle: { fontWeight: '700', marginBottom: 8 },
  input: {
    borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8,
    padding: 10, marginBottom: 8, backgroundColor: '#fff'
  },
  createBtn: { backgroundColor: '#0f62fe', padding: 12, borderRadius: 10, alignItems: 'center' },
  createText: { color: '#fff', fontWeight: '700' },

  card: {
    borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12,
    padding: 12, marginBottom: 10, backgroundColor: '#fff'
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '800' },
  client: { marginTop: 2, color: '#374151' },
  small: { color: '#6b7280' },
  hint: { marginTop: 6, fontSize: 12, color: '#6b7280', fontStyle: 'italic' },

  empty: { paddingVertical: 24, textAlign: 'center', color: '#6b7280' },
});
