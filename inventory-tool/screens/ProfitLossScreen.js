/**
 * ProfitLossScreen
 * ----------------
 * Purpose:
 *   Computes and presents high-level Profit & Loss metrics from local storage data,
 *   plus a per-material breakdown derived from dispatch history.
 *
 * Data sources (contracts):
 *   - storage.getData(key: 'materials' | 'dispatches') -> Promise<any[] | undefined>
 *     Materials record (assumed minimal shape):
 *       { id, name?, unit_cost:number, quantity:number }
 *     Dispatch record (assumed minimal shape):
 *       {
 *         materialId: string|number,
 *         materialName?: string,
 *         quantity:number,
 *         selling_price?:number,
 *         unit_cost?:number,          // cost per unit at dispatch time (if tracked)
 *         revenue?:number             // explicit dispatch revenue (overrides qty * price)
 *       }
 *
 * Metrics:
 *   - Total Revenue: Σ (dispatch.revenue ?? quantity * selling_price)
 *   - COGS:         Σ (dispatch.unit_cost * quantity)  // assumes per-dispatch cost is recorded
 *   - Gross Profit: Total Revenue − COGS
 *   - Inventory Value (on hand): Σ (material.unit_cost * material.quantity)
 *   - Per-material rollup from dispatches:
 *       totalQty, totalRevenue, totalCost, avgCost = totalCost / totalQty, profit = revenue − cost
 *
 * Rendering:
 *   - Summary cards: Revenue, COGS, Gross Profit, Inventory Value, Dispatches count.
 *   - FlatList of per-material rows with name, qty, avg cost, and profit.
 *
 * Refresh:
 *   - useFocusEffect: reloads lists on screen focus to reflect latest transactions.
 *
 * Notes & assumptions:
 *   - If dispatch.unit_cost is missing, COGS for that dispatch is treated as 0.
 *   - Currency format uses NGN symbol with locale formatting fallback.
 *   - If you adopt FIFO/LIFO or moving-average costing, replace the COGS computation accordingly.
 */

import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getData } from '../utils/storage';

export default function ProfitLossScreen() {
  const [materials, setMaterials] = useState([]);
  const [dispatches, setDispatches] = useState([]);

  // Reload data whenever screen gains focus
  useFocusEffect(
    useCallback(() => {
      (async () => {
        setMaterials((await getData('materials')) || []);
        setDispatches((await getData('dispatches')) || []);
      })();
    }, [])
  );

  // --- Aggregate P&L metrics ---
  let totalRevenue = 0;
  let totalCOGS = 0;

  const perMaterialMap = new Map(); // materialId -> rollup

  dispatches.forEach(d => {
    const qty = Number(d.quantity || 0);
    const price = Number(d.selling_price || 0);
    const revenue = Number(d.revenue ?? (qty * price));

    // Cost of goods sold assumes per-dispatch unit_cost is available
    const costPerUnit = Number(d.unit_cost ?? 0);
    const cost = costPerUnit * qty;

    totalRevenue += revenue;
    totalCOGS += cost;

    if (!perMaterialMap.has(d.materialId)) {
      perMaterialMap.set(d.materialId, {
        name: d.materialName || `#${d.materialId}`,
        totalQty: 0,
        totalRevenue: 0,
        totalCost: 0,
      });
    }
    const slot = perMaterialMap.get(d.materialId);
    slot.totalQty += qty;
    slot.totalRevenue += revenue;
    slot.totalCost += cost;
  });

  const grossProfit = totalRevenue - totalCOGS;

  // Inventory value on hand from materials store
  const inventoryValue = materials.reduce((sum, m) => {
    const unit = Number(m.unit_cost || 0);
    const qty = Number(m.quantity || 0);
    return sum + unit * qty;
  }, 0);

  // Build list for FlatList rendering
  const perMaterial = [...perMaterialMap.entries()].map(([id, s]) => {
    const avgCost = s.totalQty > 0 ? s.totalCost / s.totalQty : 0;
    return {
      id,
      name: s.name,
      avgCost,
      totalQty: s.totalQty,
      revenue: s.totalRevenue,
      cogs: s.totalCost,
      profit: s.totalRevenue - s.totalCost,
    };
  });

  // Currency formatter (NGN)
  const currency = (n) => {
    const num = Number(n) || 0;
    try { return `₦${num.toLocaleString()}`; } catch { return `₦${num}`; }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profit & Loss</Text>

      {/* Summary: Revenue / COGS / GP */}
      <View style={styles.card}>
        <Text>Total Revenue: {currency(totalRevenue)}</Text>
        <Text>COGS (from dispatch unit_cost): {currency(totalCOGS)}</Text>
        <Text style={styles.bold}>Gross Profit: {currency(grossProfit)}</Text>
      </View>

      {/* Summary: Inventory value & dispatch count */}
      <View style={styles.card}>
        <Text>Inventory Value (On Hand): {currency(inventoryValue)}</Text>
        <Text>Dispatches Count: {dispatches.length}</Text>
      </View>

      {/* Per-material breakdown */}
      <Text style={styles.subtitle}>Per-Material (from dispatch history)</Text>
      <FlatList
        data={perMaterial}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.subrow}>Qty: {item.totalQty}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text>Avg Cost: {currency(item.avgCost)}</Text>
              <Text style={styles.subrow}>Profit: {currency(item.profit)}</Text>
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={{ color: '#666' }}>No dispatch data yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  subtitle: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8 },
  card: { backgroundColor: '#f7f7f7', padding: 12, borderRadius: 8, marginVertical: 6 },
  bold: { fontWeight: '700' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  name: { fontWeight: '600' },
  subrow: { color: '#555', fontSize: 12, marginTop: 2 },
});
