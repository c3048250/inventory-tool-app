import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getData } from '../utils/storage';

export default function InventoryLogScreen() {
  const [materials, setMaterials] = useState([]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const mats = (await getData('materials')) || [];
        // optional: sort by purchase_date (newest first) if present
        mats.sort((a, b) => {
          const da = Date.parse(a?.purchase_date || 0);
          const db = Date.parse(b?.purchase_date || 0);
          return (isNaN(db) ? 0 : db) - (isNaN(da) ? 0 : da);
        });
        setMaterials(mats);
      })();
    }, [])
  );

  const totalInventoryValue = useMemo(() => {
    return materials.reduce((sum, m) => {
      const qty = Number(m.quantity ?? 0);
      const cost = Number(m.unit_cost ?? 0);
      return sum + qty * cost;
    }, 0);
  }, [materials]);

  const formatN = (n) => {
    const num = Number(n) || 0;
    try { return num.toLocaleString(); } catch { return String(num); }
  };

  const renderItem = ({ item }) => {
    const qty = Number(item.quantity ?? 0);
    const cost = Number(item.unit_cost ?? 0);
    const total = qty * cost;

    return (
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.category}>{item.category}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Quantity: </Text>
          <Text>{formatN(qty)}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Unit Cost: </Text>
          <Text>₦{formatN(cost)}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Purchase Date: </Text>
          <Text>{item.purchase_date || '-'}</Text>
        </View>

        <View style={styles.sep} />

        <Text style={styles.total}>Total Value: ₦{formatN(total)}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Inventory (All Stock)</Text>

      <View style={styles.summary}>
        <Text>Items: {materials.length}</Text>
        <Text style={styles.sumRight}>
          Grand Total Value: <Text style={styles.sumStrong}>₦{formatN(totalInventoryValue)}</Text>
        </Text>
      </View>

      {materials.length > 0 ? (
        <FlatList
          data={materials}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 16 }}
        />
      ) : (
        <Text style={styles.empty}>No materials found.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f7f7f7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  sumRight: { textAlign: 'right' },
  sumStrong: { fontWeight: '700' },
  card: {
    borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff',
    borderRadius: 8, padding: 12, marginBottom: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', marginTop: 4, alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '700' },
  category: { color: '#666' },
  label: { color: '#555', fontWeight: '500' },
  sep: { height: 1, backgroundColor: '#eee', marginVertical: 8 },
  total: { fontWeight: '700' },
  empty: { marginTop: 20, fontStyle: 'italic', color: '#777' },
});
