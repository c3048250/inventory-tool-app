import React, { useEffect, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  View, Text, TextInput, TouchableOpacity, FlatList, Alert, StyleSheet,
  SafeAreaView, KeyboardAvoidingView, Platform
} from 'react-native';

import ScreenWrapper from '../components/ScrreenWrapperr';
import { useAuth } from '../context/AuthContext';
import { listProjects, addProject } from '../utils/ProjectStore';
import { getDataP } from '../utils/scopedStorage';

const Stack = createNativeStackNavigator();

function formatMoney(n) {
  const num = Number(n || 0);
  try { return '₦' + num.toLocaleString(); } catch { return `₦${num}`; }
}
function nowParts(ts) {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return { date: `${year}-${month}-${day}`, time: `${hh}:${mm}`, year, month, day };
}

function ProjectsListScreen({ navigation }) {
  const auth = useAuth();
  const session = auth?.session;
  const role = session?.user ? session.user.role : null;
  const email = session?.user ? session.user.email : 'unknown';

  const canCreate = role === 'Admin' || role === 'ProjectManager';
  const isAdmin = role === 'Admin';

  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [budget, setBudget] = useState('');
  const [startDate, setStartDate] = useState('');

  async function load() {
    const arr = await listProjects();
    setItems(Array.isArray(arr) ? arr : []);
  }
  useEffect(() => {
    const unsub = navigation.addListener('focus', load);
    return unsub;
  }, [navigation]);

  async function createProject() {
    if (!name.trim()) return Alert.alert('Project name is required.');
    if (!client.trim()) return Alert.alert('Client name is required.');

    let budgetNum = 0;
    if (budget.trim()) {
      const b = parseFloat(budget);
      if (isNaN(b) || b < 0) return Alert.alert('Invalid budget', 'Enter a valid non-negative number.');
      budgetNum = b;
    }

    const ts = Date.now();
    const parts = nowParts(ts);

    const p = {
      id: String(ts),
      name: name.trim(),
      client: client.trim(),
      budget: budgetNum,
      startDate: startDate.trim() || null,
      createdAt: ts,
      createdBy: email,
      createdYear: parts.year,
      createdMonth: parts.month,
      createdDay: parts.day,
      createdDate: parts.date,
      createdTime: parts.time,
      status: 'active',
    };

    await addProject(p);
    setName(''); setClient(''); setBudget(''); setStartDate('');
    load();
  }

  const renderItem = ({ item }) => {
    const createdLine = item.createdDate && item.createdTime
      ? `${item.createdDate}  •  ${item.createdTime}`
      : '';
    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('ProjectDetail', { projectId: item.id })}
        style={styles.card}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          {typeof item.budget === 'number' ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{formatMoney(item.budget)}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.subtle}>
          Client: <Text style={styles.bold}>{item.client || '—'}</Text>
        </Text>
        <Text style={styles.subtle}>
          Created: <Text style={styles.bold}>{createdLine || '—'}</Text>
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}
      >
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={{ padding: 16 }}>
              <Text style={styles.h1}>Projects</Text>

              {isAdmin ? (
                <TouchableOpacity
                  onPress={() => navigation.navigate('GlobalInventory')}
                  style={styles.linkBtn}
                >
                  <Text style={styles.linkBtnText}>Go to Global Inventory</Text>
                </TouchableOpacity>
              ) : null}

              {canCreate ? (
                <View style={styles.form}>
                  <Text style={styles.formTitle}>New Project</Text>

                  <TextInput
                    placeholder="Project name"
                    value={name}
                    onChangeText={setName}
                    style={styles.input}
                  />
                  <TextInput
                    placeholder="Client name"
                    value={client}
                    onChangeText={setClient}
                    style={styles.input}
                  />
                  <TextInput
                    placeholder="Budget (₦) — e.g. 1500000"
                    value={budget}
                    onChangeText={setBudget}
                    keyboardType="numeric"
                    inputMode="decimal"
                    style={styles.input}
                  />
                  <TextInput
                    placeholder="Start date (optional, YYYY-MM-DD)"
                    value={startDate}
                    onChangeText={setStartDate}
                    style={styles.input}
                  />

                  <TouchableOpacity onPress={createProject} style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>Create Project</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          }
          contentContainerStyle={{ paddingBottom: 16 }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ProjectDetailScreen({ route, navigation }) {
  const auth = useAuth();
  const canOpen = auth?.canOpen ?? (() => false);
  const projectId = route?.params?.projectId ?? null;

  const [materials, setMaterials] = React.useState([]);

  const loadMaterials = React.useCallback(async () => {
    const list = (await getDataP(projectId, 'materials')) || [];
    list.sort((a, b) => String(a.name).localeCompare(String(b.name)));
    setMaterials(Array.isArray(list) ? list : []);
  }, [projectId]);

  React.useEffect(() => { loadMaterials(); }, [loadMaterials]);
  React.useEffect(() => {
    const unsub = navigation.addListener('focus', loadMaterials);
    return unsub;
  }, [navigation, loadMaterials]);

  return (
    <ScreenWrapper>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 20, fontWeight: '800', marginBottom: 12 }}>Project</Text>

        {canOpen('AddMaterial') && (
          <TouchableOpacity
            onPress={() => navigation.navigate('AddMaterial', { projectId })}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Add Material (Project)</Text>
          </TouchableOpacity>
        )}

        {canOpen('Receive') && (
          <TouchableOpacity
            onPress={() => navigation.navigate('Receive', { projectId })}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Receive Material</Text>
          </TouchableOpacity>
        )}

        {canOpen('Dispatch') && (
          <TouchableOpacity
            onPress={() => navigation.navigate('Dispatch', { projectId })}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Dispatch Material</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={() => navigation.navigate('Home')} style={styles.ghostBtn}>
          <Text style={styles.ghostBtnText}>Go to Dashboard</Text>
        </TouchableOpacity>
      </View>
    </ScreenWrapper>
  );
}

function GlobalInventoryScreen({ navigation }) {
  const auth = useAuth();
  const session = auth?.session;
  const role = session?.user ? session.user.role : null;
  const isAdmin = role === 'Admin';

  return (
    <ScreenWrapper>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 20, fontWeight: '800', marginBottom: 12 }}>Global Inventory</Text>

        {isAdmin ? (
          <TouchableOpacity
            onPress={() => navigation.navigate('AddMaterial', { scope: 'global' })}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Add Global Material</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity onPress={() => navigation.navigate('Home')} style={styles.ghostBtn}>
          <Text style={styles.ghostBtnText}>Go to Dashboard</Text>
        </TouchableOpacity>
      </View>
    </ScreenWrapper>
  );
}

export default function ProjectsStack() {
  const { logout } = useAuth();

  return (
    <Stack.Navigator
      screenOptions={({ navigation }) => ({
        headerTitleAlign: 'center',
        headerRight: () => (
          <View style={{ flexDirection: 'row', gap: 12, marginRight: 8 }}>
            <TouchableOpacity onPress={() => navigation.navigate('Home')}>
              <Text style={{ color: '#1E90FF', fontWeight: '700' }}>Dashboard</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={logout}>
              <Text style={{ color: '#DC2626', fontWeight: '700' }}>Logout</Text>
            </TouchableOpacity>
          </View>
        ),
      })}
    >
      <Stack.Screen name="ProjectsList" component={ProjectsListScreen} options={{ title: 'Projects' }} />
      <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} options={{ title: 'Project' }} />
      <Stack.Screen name="GlobalInventory" component={GlobalInventoryScreen} options={{ title: 'Global Inventory' }} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 22, fontWeight: '800', marginBottom: 10 },

  // form
  form: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 10, marginBottom: 12, backgroundColor: '#fff' },
  formTitle: { fontWeight: '700', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 8, padding: 10, marginBottom: 8, borderColor: '#ccc', backgroundColor: '#fff' },
  primaryBtn: { backgroundColor: '#1E90FF', padding: 12, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  primaryBtnText: { color: '#fff', fontWeight: '700' },

  // link button
  linkBtn: { padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#1E90FF', marginBottom: 12 },
  linkBtnText: { color: '#1E90FF', fontWeight: '700' },

  // project card
  card: { padding: 12, borderWidth: 1, borderColor: '#eee', borderRadius: 10, marginBottom: 8, backgroundColor: '#fff' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  cardTitle: { fontWeight: '800', fontSize: 16, color: '#111' },
  subtle: { color: '#555', marginTop: 2 },
  bold: { fontWeight: '700', color: '#111' },

  // budget badge for project list
  badge: {
    backgroundColor: '#EEF2FF',
    borderColor: '#6366F1',
    borderWidth: 1,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  badgeText: { color: '#3730A3', fontWeight: '800', fontSize: 12 },

  // quantity badge on material cards
  badgeQty: {
    backgroundColor: '#EEF2FF',
    borderColor: '#6366F1',
    borderWidth: 1,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: '800',
    color: '#3730A3',
  },

  // ghost button
  ghostBtn: { borderWidth: 1, borderColor: '#1E90FF', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  ghostBtnText: { color: '#1E90FF', fontWeight: '700' },

  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
