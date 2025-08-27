/**
 * ReceiveMaterialScreen
 * ---------------------
 * Purpose:
 *   Receive (increase) stock for an existing material and persist both:
 *     1) Updated material quantity (and optionally unit_cost, purchase_date)
 *     2) A receipt log entry for audit/history
 *
 * Scope:
 *   - If `route.params.projectId` exists, reads/writes in that project scope.
 *   - Otherwise, operates in global scope (projectId = null).
 *
 * Storage contracts (projectStorage):
 *   - getDataP(projectId|null, key) -> Promise<any[] | undefined>
 *   - saveDataP(projectId|null, key, value) -> Promise<void>
 *   Keys used:
 *     - 'materials' : [{ id, name, category, quantity, reorder_level, unit_cost, purchase_date, ... }]
 *     - 'receipts'  : [{ id, materialId, materialName, quantity, unit_cost|null, purchase_date|null, timestamp, note, projectId|null }]
 *
 * Behaviour:
 *   - Lists existing materials; user selects one to receive stock into.
 *   - Validates positive numeric quantity.
 *   - Optional overrides:
 *       - purchase_date: sets/updates on material and stored on receipt
 *       - unitCostOverride: if provided, replaces material.unit_cost and used in receipt; else leave as-is
 *   - Persists changes, resets form, notifies success, navigates back.
 *
 * UX notes:
 *   - Header explains scope; list item shows name, on-hand qty, category, reorder level, prior unit cost/date.
 *   - Footer form appears only when there are materials in this scope.
 *
 * Assumptions:
 *   - `id` of material is stable and unique.
 *   - `unit_cost` is stored in the material object (used elsewhere for inventory value).
 *   - Date entry is free-text ('YYYY-MM-DD'); consider a DatePicker to reduce format errors.
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, TextInput, Button, StyleSheet, Alert,
  TouchableOpacity, KeyboardAvoidingView, Platform, FlatList
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getDataP, saveDataP } from '../utils/projectStorage';

export default function ReceiveMaterialScreen({ navigation, route }) {
  const projectId = route && route.params ? route.params.projectId : null;

  // Data & form state
  const [materials, setMaterials] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [qty, setQty] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');         
  const [unitCostOverride, setUnitCostOverride] = useState(''); 

  // Load materials for current scope
  const load = useCallback(async () => {
    const list = (await getDataP(projectId, 'materials')) || [];
    setMaterials(list);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const selectedMaterial = materials.find(m => m.id === selectedId);

  // Persist: update material qty/cost/date + append receipt log
  const handleReceive = async () => {
    if (!selectedId) return Alert.alert('Select material', 'Tap a material from the list.');

    // Quantity validation
    const amount = parseInt(qty, 10);
    if (!qty || isNaN(amount) || amount <= 0) {
      return Alert.alert('Invalid quantity', 'Enter a positive number.');
    }

    // Optional unit cost override validation
    const cost = unitCostOverride.trim() ? parseFloat(unitCostOverride) : null;
    if (unitCostOverride.trim() && (isNaN(cost) || cost < 0)) {
      return Alert.alert('Invalid Unit Cost', 'Enter a valid non-negative number.');
    }

    // 1) Update material in scoped store
    const updated = materials.map(m => {
      if (m.id !== selectedId) return m;
      const newQty = Number(m.quantity || 0) + amount;
      return {
        ...m,
        quantity: newQty,
        unit_cost: cost !== null ? cost : m.unit_cost,
        purchase_date: (purchaseDate || '').trim() || m.purchase_date,
      };
    });
    await saveDataP(projectId, 'materials', updated);
    setMaterials(updated);

    // 2) Append receipt entry (scoped)
    const receipts = (await getDataP(projectId, 'receipts')) || [];
    receipts.push({
      id: Date.now(),
      materialId: selectedId,
      materialName: selectedMaterial?.name ?? '',
      quantity: amount,
      unit_cost: cost,        
      purchase_date: purchaseDate || null,  
      timestamp: new Date().toISOString(),
      note: 'Stock received',
      projectId: projectId || null,
    });
    await saveDataP(projectId, 'receipts', receipts);

    // Reset + notify + back
    setQty('');
    setPurchaseDate('');
    setUnitCostOverride('');
    Alert.alert('Success', 'Stock received and inventory updated.');
    navigation.goBack();
  };

  // List row renderer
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
        {!!item.unit_cost && <Text style={styles.itemMeta}>Unit Cost: ₦{Number(item.unit_cost).toLocaleString()}</Text>}
        {!!item.purchase_date && <Text style={styles.itemMeta}>Last Purchase: {item.purchase_date}</Text>}
      </TouchableOpacity>
    );
  };

  return (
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
              {projectId ? 'Receive Material (Project)' : 'Receive Material'}
            </Text>
            {materials.length === 0 && <Text>No materials in this scope. Please add materials first.</Text>}
            {materials.length > 0 && <Text style={styles.label}>Tap a material to select</Text>}
          </View>
        }
        ListFooterComponent={
          materials.length > 0 && (
            <View style={styles.footer}>
              <Text style={styles.label}>Quantity Received</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                inputMode="numeric"
                value={qty}
                onChangeText={setQty}
                placeholder="e.g. 25"
              />

              <Text style={styles.label}>Purchase Date (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                value={purchaseDate}
                onChangeText={setPurchaseDate}
              />

              <Text style={styles.label}>Unit Cost Override (optional)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                inputMode="decimal"
                placeholder="e.g. 3100"
                value={unitCostOverride}
                onChangeText={setUnitCostOverride}
              />

              <Button title="Save Receipt" onPress={handleReceive} />
            </View>
          )
        }
        contentContainerStyle={styles.listContainer}
        extraData={selectedId}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  listContainer: { padding: 16 },
  header: { marginBottom: 12 },
  footer: { marginTop: 12 },
  title: { fontSize: 22, fontWeight: '600', marginBottom: 12 },
  label: { marginTop: 12, marginBottom: 6, fontWeight: '500' },
  input: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 6,
    padding: 10, marginBottom: 10,
  },
  item: {
    padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    marginBottom: 8, backgroundColor: '#fafafa',
  },
  itemSelected: { borderColor: '#28a745', backgroundColor: '#eefaf0' },
  itemTitle: { fontSize: 16, fontWeight: '600' },
  itemMeta: { color: '#555', marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
