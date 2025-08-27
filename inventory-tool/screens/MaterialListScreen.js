import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getData } from '../utils/storage';
import SearchBar from '../components/SearchBar';

export default function MaterialListScreen({ navigation }) {
  const [materials, setMaterials] = useState([]);
  const [q, setQ] = useState('');

  const load = async () => {
    const mats = (await getData('materials')) || [];
    setMaterials(mats);
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const filtered = materials.filter(m => {
    const s = `${m.name} ${m.category}`.toLowerCase();
    return s.includes(q.trim().toLowerCase());
  });

  const renderItem = ({ item }) => {
    const low = item.quantity <= item.reorder_level;
    return (
      <TouchableOpacity
        style={[styles.card, low && styles.cardLow]}
        onPress={() => navigation.navigate('MaterialDetail', { id: item.id })}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.name}>{item.name}</Text>
          {low && <Text style={styles.badge}>LOW</Text>}
        </View>
        <Text>Category: {item.category}</Text>
        <Text>Qty: {item.quantity} • Reorder: {item.reorder_level}</Text>
        <Text>Unit Cost: ₦{Number(item.unit_cost ?? 0).toLocaleString()}</Text>
        <Text>Purchase Date: {item.purchase_date || '-'}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <SearchBar value={q} onChangeText={setQ} placeholder="Search by name or category" />
      {filtered.length > 0 ? (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingTop: 8 }}
        />
      ) : (
        <Text style={styles.empty}>No matching materials.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  card: { borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff', borderRadius: 8, padding: 12, marginBottom: 10 },
  cardLow: { borderColor: '#d9534f', backgroundColor: '#fff5f5' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '700' },
  badge: { color: '#fff', backgroundColor: '#d9534f', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, fontSize: 12, fontWeight: '700' },
  empty: { padding: 16, color: '#777' },
});
