import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Button } from 'react-native';
import { getData } from '../utils/storage';
import { useFocusEffect } from '@react-navigation/native';

export default function MaterialDetailScreen({ route, navigation }) {
  const { id } = route.params || {};
  const [material, setMaterial] = useState(null);
  const [dispatchHistory, setDispatchHistory] = useState([]);
  const [receiveHistory, setReceiveHistory] = useState([]);

  const loadMaterial = async () => {
    const mats = (await getData('materials')) || [];
    const m = mats.find(x => String(x.id) === String(id));
    if (!m) {
      Alert.alert('Not found', 'Material not found.');
      navigation.goBack();
      return;
    }
    setMaterial(m);

    const allDispatch = (await getData('dispatches')) || [];
    setDispatchHistory(allDispatch.filter(d => String(d.materialId) === String(id)));

    const allReceipts = (await getData('receipts')) || [];
    setReceiveHistory(allReceipts.filter(r => String(r.materialId) === String(id)));
  };

  useFocusEffect(useCallback(() => { loadMaterial(); }, [id]));

  if (!material) return null;

  const n = (v) => Number(v || 0);
  const currency = (v) => {
    const x = n(v);
    try { return `₦${x.toLocaleString()}`; } catch { return `₦${x}`; }
  };

  // Current stock value
  const stockValue = n(material.quantity) * n(material.unit_cost);

  // ---- P&L calculations ----
  const totalPurchasedQty = receiveHistory.reduce((s, r) => s + n(r.quantity), 0);
  const totalPurchaseCost = receiveHistory.reduce((s, r) => s + n(r.quantity) * n(r.unit_cost), 0);

  const totalDispatchedQty = dispatchHistory.reduce((s, d) => s + n(d.quantity), 0);
  const totalRevenue = dispatchHistory.reduce((s, d) => {
   
    const rev = d.revenue != null ? n(d.revenue) : n(d.quantity) * n(d.selling_price);
    return s + rev;
  }, 0);

 
  const estimatedCOGS = n(material.unit_cost) * totalDispatchedQty;
  const grossProfit = totalRevenue - estimatedCOGS;
  const profitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) : 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }}>
      <Button title="Edit Material" onPress={() => navigation.navigate('EditMaterial', { id: material.id })} />

      <Text style={styles.title}>{material.name}</Text>
      <Text style={styles.row}>Category: {material.category}</Text>
      <Text style={styles.row}>Quantity: {material.quantity}</Text>
      <Text style={styles.row}>Reorder Level: {material.reorder_level}</Text>
      <Text style={styles.row}>Unit Cost: {currency(material.unit_cost)}</Text>
      <Text style={styles.row}>Last Purchase Date: {material.purchase_date || '-'}</Text>
      <Text style={[styles.row, styles.bold]}>Stock Value: {currency(stockValue)}</Text>

      {/* Profit & Loss summary */}
      <View style={[styles.section, styles.card]}>
        <Text style={styles.sectionTitle}>Profit & Loss (This Material)</Text>

        <View style={styles.rowBetween}>
          <Text>Total Purchased Qty</Text><Text>{totalPurchasedQty}</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text>Total Purchase Cost</Text><Text>{currency(totalPurchaseCost)}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.rowBetween}>
          <Text>Total Dispatched Qty</Text><Text>{totalDispatchedQty}</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text>Total Revenue</Text><Text>{currency(totalRevenue)}</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text>Estimated COGS</Text><Text>{currency(estimatedCOGS)}</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.bold}>Gross Profit</Text><Text style={styles.bold}>{currency(grossProfit)}</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text>Profit Margin</Text><Text>{(profitMargin * 100).toFixed(1)}%</Text>
        </View>

        <Text style={styles.note}>
          Note: COGS uses current Unit Cost × Dispatched Qty (simple average-cost). This keeps the app light and offline.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Receive History</Text>
        {receiveHistory.length ? receiveHistory.map(r => (
          <View key={r.id} style={styles.item}>
            <Text>Qty: {r.quantity}  •  Unit Cost: {currency(r.unit_cost)}</Text>
            <Text>Date: {r.purchase_date || r.timestamp?.slice(0,10) || '-'}</Text>
          </View>
        )) : <Text style={styles.dim}>No receive records.</Text>}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Dispatch History</Text>
        {dispatchHistory.length ? dispatchHistory.map(d => (
          <View key={d.id} style={styles.item}>
            <Text>Qty: {d.quantity}  •  Sell: {currency(d.selling_price)}  •  Rev: {currency(d.revenue != null ? d.revenue : n(d.quantity)*n(d.selling_price))}</Text>
            <Text>Site: {d.site || '-'}  •  Date: {d.timestamp?.slice(0,10) || '-'}</Text>
          </View>
        )) : <Text style={styles.dim}>No dispatch records.</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 10 },
  row: { marginBottom: 6, fontSize: 15 },
  bold: { fontWeight: '700' },
  section: { marginTop: 18 },
  sectionTitle: { fontSize: 17, fontWeight: '600', marginBottom: 8 },
  item: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  dim: { color: '#777', fontStyle: 'italic' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 8 },
  card: { borderWidth: 1, borderColor: '#eee', borderRadius: 8, padding: 12, backgroundColor: '#fafafa' },
  note: { marginTop: 6, fontSize: 12, color: '#666' },
});
