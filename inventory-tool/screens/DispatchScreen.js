// screens/DispatchScreen.js
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Platform,
  FlatList,
  SafeAreaView,
  KeyboardAvoidingView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
// ⬇️ Scoped storage: per-project or global
import { getDataP, saveDataP } from '../utils/projectStorage';

export default function DispatchScreen({ navigation, route }) {
  const projectId = route && route.params ? route.params.projectId : null;

  const [materials, setMaterials] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [qty, setQty] = useState('');
  const [site, setSite] = useState('');
  const [sellingOverride, setSellingOverride] = useState('');

  const load = useCallback(async () => {
    const list = (await getDataP(projectId, 'materials')) || [];
    setMaterials(list);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const selectedMaterial = materials.find(m => m.id === selectedId);
  const selectedDefaultPrice = selectedMaterial ? Number(selectedMaterial.selling_price || 0) : 0;

  const handleDispatch = async () => {
    if (!selectedId) return Alert.alert('Select material', 'Tap a material from the list.');
    if (!selectedMaterial) return Alert.alert('Not found', 'Selected material is no longer available.');

    const sell = sellingOverride.trim() ? parseFloat(sellingOverride) : selectedDefaultPrice;
    if (isNaN(sell) || sell < 0) return Alert.alert('Invalid price', 'Enter a valid price.');

    const amount = parseInt(qty, 10);
    if (!qty || isNaN(amount) || amount <= 0) return Alert.alert('Invalid quantity', 'Enter a positive number.');
    if (!site.trim()) return Alert.alert('Missing site', 'Enter destination/site.');
    if (Number(selectedMaterial.quantity) < amount) {
      return Alert.alert('Insufficient stock', `Only ${selectedMaterial.quantity} available.`);
    }

    // Update scoped materials
    const updated = materials.map(m =>
      m.id === selectedId ? { ...m, quantity: Number(m.quantity || 0) - amount } : m
    );
    await saveDataP(projectId, 'materials', updated);
    setMaterials(updated);

    // Append scoped dispatch log
    const logs = (await getDataP(projectId, 'dispatches')) || [];
    logs.push({
      id: Date.now(),
      materialId: selectedId,
      materialName: selectedMaterial.name,
      quantity: amount,
      site: site.trim(),
      timestamp: new Date().toISOString(),
      selling_price: sell,
      revenue: sell * amount,
      unit_cost: Number(selectedMaterial.unit_cost || 0),
      projectId: projectId || null,
    });
    await saveDataP(projectId, 'dispatches', logs);

    // Reset and exit
    setQty('');
    setSite('');
    setSellingOverride('');
    setSelectedId(null);
    Alert.alert('Success', 'Dispatch recorded.');

    if (projectId) {
      navigation.goBack();
    } else {
      navigation.goBack(); // or navigation.navigate('Home');
    }
  };

  const renderItem = ({ item }) => {
    const isSelected = item.id === selectedId;
    return (
      <TouchableOpacity
        style={[styles.item, isSelected && styles.itemSelected]}
        onPress={() => setSelectedId(item.id)}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.itemTitle}>{item.name}</Text>
          <Text style={styles.itemMeta}>{item.quantity} in stock</Text>
        </View>
        <Text style={styles.itemMeta}>Category: {item.category}</Text>
        <Text style={styles.itemMeta}>Reorder: {item.reorder_level}</Text>
      </TouchableOpacity>
    );
  };

  return (
    // No ScreenWrapper here — FlatList is the only vertical scroller
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}
      >
        <FlatList
          data={materials}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.header}>
              <Text style={styles.title}>
                {projectId ? 'Dispatch Material (Project)' : 'Dispatch Material'}
              </Text>
              {materials.length === 0 && (
                <Text>No materials in this scope. Please add materials first.</Text>
              )}
              {materials.length > 0 && (
                <Text style={styles.label}>Tap a material to select</Text>
              )}
            </View>
          }
          ListFooterComponent={
            materials.length > 0 && (
              <View style={styles.footer}>
                <Text style={styles.label}>Quantity</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  inputMode="numeric"
                  maxLength={9}
                  value={qty}
                  onChangeText={setQty}
                  placeholder="e.g. 10"
                />

                <Text style={styles.label}>Destination / Site</Text>
                <TextInput
                  style={styles.input}
                  value={site}
                  onChangeText={setSite}
                  placeholder="e.g. Site A (Foundation)"
                />

                <Text style={styles.label}>Selling Price</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={sellingOverride}
                  onChangeText={setSellingOverride}
                  placeholder={'e.g. ' + String(selectedDefaultPrice)}
                />

                <Button title="Submit Dispatch" onPress={handleDispatch} />
              </View>
            )
          }
          contentContainerStyle={styles.listContainer}
          extraData={selectedId}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  listContainer: { padding: 16 },
  header: { marginBottom: 12 },
  footer: { marginTop: 12 },
  title: { fontSize: 22, fontWeight: '600', marginBottom: 12 },
  label: { marginTop: 12, marginBottom: 6, fontWeight: '500' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 10,
    marginBottom: 10,
  },
  item: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#fafafa',
  },
  itemSelected: { borderColor: '#007bff', backgroundColor: '#e7f0ff' },
  itemTitle: { fontSize: 16, fontWeight: '600' },
  itemMeta: { color: '#555', marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
