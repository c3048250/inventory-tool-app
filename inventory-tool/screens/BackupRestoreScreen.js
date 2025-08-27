import React, { useState } from 'react';
import { View, Text, Button, StyleSheet, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { getData, saveData } from '../utils/storage';

export default function BackupRestoreScreen() {
  const [lastAction, setLastAction] = useState('');

  const backupData = async () => {
    try {
      const materials = (await getData('materials')) || [];
      const json = JSON.stringify(materials, null, 2);

      const fileUri = `${FileSystem.documentDirectory}inventory_backup.json`;
      await FileSystem.writeAsStringAsync(fileUri, json);

      Alert.alert('Backup Created', `Backup saved to app storage:\n${fileUri}`);
      setLastAction('Backup created successfully.');
    } catch (error) {
      Alert.alert('Error', 'Could not create backup.');
      console.error(error);
    }
  };

  const restoreData = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
      if (result.type === 'cancel') return;

      const content = await FileSystem.readAsStringAsync(result.uri);
      const parsed = JSON.parse(content);

      if (!Array.isArray(parsed)) {
        Alert.alert('Invalid File', 'This file does not look like a valid inventory backup.');
        return;
      }

      await saveData('materials', parsed);
      Alert.alert('Restore Complete', 'Inventory restored successfully.');
      setLastAction('Restore completed.');
    } catch (error) {
      Alert.alert('Error', 'Could not restore data.');
      console.error(error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Backup & Restore Inventory</Text>
      <View style={styles.buttonGroup}>
        <Button title="Create Backup" onPress={backupData} />
      </View>
      <View style={styles.buttonGroup}>
        <Button title="Restore from File" onPress={restoreData} />
      </View>
      {lastAction ? <Text style={styles.status}>{lastAction}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff', margin: 'auto', alignItem: 'center' },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  buttonGroup: { marginBottom: 16 },
  status: { marginTop: 20, fontStyle: 'italic', color: 'green' },
});
