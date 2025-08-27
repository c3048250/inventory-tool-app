import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { getData, saveData } from '../utils/storage';

export default function EditMaterialScreen({ route, navigation }) {
  const { id } = route.params || {};
  const [material, setMaterial] = useState(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reorderLevel, setReorderLevel] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');

  useEffect(() => {
    (async () => {
      const mats = (await getData('materials')) || [];
      const m = mats.find(x => String(x.id) === String(id));
      if (!m) {
        Alert.alert('Not found', 'Material no longer exists.');
        navigation.goBack();
        return;
      }
      setMaterial(m);
      setName(m.name || '');
      setCategory(m.category || '');
      setQuantity(String(m.quantity ?? ''));
      setReorderLevel(String(m.reorder_level ?? ''));
      setUnitCost(String(m.unit_cost ?? ''));
      setPurchaseDate(m.purchase_date || '');
    })();
  }, [id]);

  const onSave = async () => {
    const qtyNum = parseInt(quantity, 10);
    const reorderNum = parseInt(reorderLevel, 10);
    const costNum = parseFloat(unitCost);

    if (!name.trim() || !category.trim()) return Alert.alert('Missing', 'Name and Category are required.');
    if (isNaN(qtyNum) || qtyNum < 0) return Alert.alert('Invalid', 'Quantity must be a non-negative number.');
    if (isNaN(reorderNum) || reorderNum < 0) return Alert.alert('Invalid', 'Reorder level must be a non-negative number.');
    if (isNaN(costNum) || costNum < 0) return Alert.alert('Invalid', 'Unit cost must be a non-negative number.');

    const mats = (await getData('materials')) || [];
    const updated = mats.map(m => m.id === material.id ? {
      ...m,
      name: name.trim(),
      category: category.trim(),
      quantity: qtyNum,
      reorder_level: reorderNum,
      unit_cost: costNum,
      purchase_date: purchaseDate.trim(),
    } : m);

    await saveData('materials', updated);
    Alert.alert('Saved', 'Material updated successfully.');
    navigation.goBack();
  };

  const onDelete = async () => {
    Alert.alert('Delete', 'Remove this material from inventory?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const mats = (await getData('materials')) || [];
          const updated = mats.filter(m => m.id !== material.id);
          await saveData('materials', updated);
          Alert.alert('Deleted', 'Material removed.');
          navigation.goBack();
        }
      }
    ]);
  };

  if (!material) return null;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={80}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Edit Material</Text>

        <Text style={styles.label}>Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} />

        <Text style={styles.label}>Category</Text>
        <TextInput style={styles.input} value={category} onChangeText={setCategory} />

        <Text style={styles.label}>Quantity</Text>
        <TextInput style={styles.input} keyboardType="numeric" inputMode="numeric" value={quantity} onChangeText={setQuantity} />

        <Text style={styles.label}>Reorder Level</Text>
        <TextInput style={styles.input} keyboardType="numeric" inputMode="numeric" value={reorderLevel} onChangeText={setReorderLevel} />

        <Text style={styles.label}>Unit Cost (₦)</Text>
        <TextInput style={styles.input} keyboardType="numeric" inputMode="decimal" value={unitCost} onChangeText={setUnitCost} />

        <Text style={styles.label}>Purchase Date</Text>
        <TextInput style={styles.input} placeholder="YYYY-MM-DD" value={purchaseDate} onChangeText={setPurchaseDate} />

        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Button title="Save" onPress={onSave} />
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Button title="Delete" color="#d9534f" onPress={onDelete} />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#fff', flexGrow: 1 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  label: { marginTop: 12, marginBottom: 6, fontWeight: '500' },
  input: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 6,
    padding: 10
  },
  row: { flexDirection: 'row', marginTop: 16 }
});
