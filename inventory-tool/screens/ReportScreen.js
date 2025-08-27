import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getData } from '../utils/storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

export default function ReportScreen() {
  const [materials, setMaterials] = useState([]);
  const [dispatches, setDispatches] = useState([]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const mats = (await getData('materials')) || [];
        const logs = (await getData('dispatches')) || [];
        setMaterials(mats);
        setDispatches(logs);
      })();
    }, [])
  );

  const lowStockCount = materials.filter(m => m.quantity <= m.reorder_level).length;

  const renderItem = ({ item }) => {
    const low = item.quantity <= item.reorder_level;
    const unitCost = Number(item.unit_cost ?? 0);
    const totalValue = (Number(item.quantity ?? 0) * unitCost) || 0;

    return (
      <View style={[styles.item, low && styles.itemLow]}>
        <View style={styles.rowBetween}>
          <Text style={styles.name}>{item.name}</Text>
          {low && <Text style={styles.badge}>LOW</Text>}
        </View>
        <Text>Category: {item.category}</Text>
        <Text>
          Quantity: <Text style={low ? styles.lowText : undefined}>{item.quantity}</Text>
        </Text>
        <Text>Reorder Level: {item.reorder_level}</Text>
        <Text>Unit Cost: ₦{formatNumber(unitCost)}</Text>
        <Text>Purchase Date: {item.purchase_date || '-'}</Text>
        <Text style={styles.totalValue}>
          Total Value: ₦{formatNumber(totalValue)}
        </Text>
      </View>
    );
  };

  const exportCSV = async () => {
    if (materials.length === 0 && dispatches.length === 0) {
      Alert.alert('No Data', 'There is no data to export.');
      return;
    }

    const header = [
      'dataset', 'name', 'category', 'quantity', 'reorder_level',
      'unit_cost', 'purchase_date', 'total_value',
      'material_id', 'material_name', 'dispatched_qty', 'site', 'timestamp'
    ];

    const materialRows = materials.map(m => {
      const qty = Number(m.quantity ?? 0);
      const cost = Number(m.unit_cost ?? 0);
      const total = qty * cost;
      return [
        'materials',
        safe(m.name),
        safe(m.category),
        String(qty),
        String(m.reorder_level ?? ''),
        String(cost),
        safe(m.purchase_date ?? ''),
        String(total),
        '', '', '', '', ''
      ].join(',');
    });

    const dispatchRows = dispatches.map(d => [
      'dispatches',
      '', '', '', '', '', '', '',
      String(d.materialId ?? ''),
      safe(d.materialName ?? ''),
      String(d.quantity ?? ''),
      safe(d.site ?? ''),
      safe(d.timestamp ?? '')
    ].join(','));

    const csvString = [
      header.join(','),
      ...materialRows,
      ...dispatchRows
    ].join('\n');

    try {
      const fileUri = FileSystem.documentDirectory + 'inventory_full_export.csv';
      await FileSystem.writeAsStringAsync(fileUri, csvString, { encoding: FileSystem.EncodingType.UTF8 });

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Exported', `CSV saved at: ${fileUri}`);
        return;
      }
      await Sharing.shareAsync(fileUri);
    } catch (err) {
      console.error('Export error:', err);
      Alert.alert('Error', 'Failed to export CSV file.');
    }
  };

  const exportPDF = async () => {
    if (materials.length === 0) {
      Alert.alert('No Data', 'No inventory data to print.');
      return;
    }

    let html = `
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h1 { text-align: center; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
        </style>
      </head>
      <body>
        <h1>Inventory Report</h1>
        <table>
          <tr>
            <th>Name</th>
            <th>Category</th>
            <th>Quantity</th>
            <th>Unit Cost</th>
            <th>Purchase Date</th>
            <th>Total Value</th>
          </tr>
    `;

    materials.forEach(m => {
      const qty = Number(m.quantity ?? 0);
      const cost = Number(m.unit_cost ?? 0);
      const total = qty * cost;
      html += `
        <tr>
          <td>${m.name || ''}</td>
          <td>${m.category || ''}</td>
          <td>${qty}</td>
          <td>₦${cost}</td>
          <td>${m.purchase_date || ''}</td>
          <td>₦${total}</td>
        </tr>
      `;
    });

    html += `
        </table>
      </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('PDF Created', `File saved at: ${uri}`);
        return;
      }
      await Sharing.shareAsync(uri);
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to create PDF.');
    }
  };

  const safe = (val) => {
    const s = String(val ?? '');
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const formatNumber = (n) => {
    const num = Number(n) || 0;
    try { return num.toLocaleString(); } catch { return String(num); }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Inventory Report</Text>

      <View style={styles.summary}>
        <Text>Total materials: {materials.length}</Text>
        <Text>Low stock: <Text style={styles.lowText}>{lowStockCount}</Text></Text>
        <Text>Dispatch entries: {dispatches.length}</Text>
      </View>

      <TouchableOpacity style={styles.exportBtn} onPress={exportCSV}>
        <Text style={styles.exportText}>📤 Export Materials + Dispatch Logs (CSV)</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.exportBtn, { backgroundColor: '#007bff' }]} onPress={exportPDF}>
        <Text style={styles.exportText}>🖨 Generate Printable Inventory PDF</Text>
      </TouchableOpacity>

      {materials.length > 0 ? (
        <FlatList
          data={materials}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
        />
      ) : (
        <Text style={styles.empty}>No materials found.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  summary: {
    flexDirection: 'row', justifyContent: 'space-between',
    backgroundColor: '#f7f7f7', padding: 12, borderRadius: 8, marginBottom: 12,
  },
  item: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 6,
    padding: 15, marginBottom: 12, backgroundColor: '#fff',
  },
  itemLow: { borderColor: '#d9534f', backgroundColor: '#fff5f5' },
  name: { fontSize: 18, fontWeight: 'bold' },
  badge: {
    color: '#fff', backgroundColor: '#d9534f',
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden',
    fontSize: 12, fontWeight: '700',
  },
  lowText: { color: '#d9534f', fontWeight: '700' },
  totalValue: { marginTop: 6, fontWeight: '700' },
  empty: { marginTop: 20, fontStyle: 'italic', color: '#777' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  exportBtn: {
    backgroundColor: '#28a745',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center'
  },
  exportText: { color: '#fff', fontWeight: '600' },
});
