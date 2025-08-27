import React, { useState } from 'react';
import { View, Modal, TouchableOpacity, Text, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { getData, saveData } from '../utils/storage';

export default function BackupRestoreButton({
  color = '#333',
  size = 26,
  style,
  iconName = 'cloud-upload-outline',
  label = 'Backup & Restore',
}) {
  const [visible, setVisible] = useState(false);

  const open = () => setVisible(true);
  const close = () => setVisible(false);

  const handleBackup = async () => {
    try {
      const materials = (await getData('materials')) || [];
      const dispatches = (await getData('dispatches')) || [];
      const payload = {
        version: 1,
        backupDate: new Date().toISOString(),
        materials,
        dispatches,
      };
      const fileUri = `${FileSystem.documentDirectory}inventory_backup_${Date.now()}.json`;
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(payload, null, 2));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri);
      } else {
        Alert.alert('Backup Saved', `File saved at:\n${fileUri}`);
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to create backup.');
    }
  };

  const handleRestore = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
      if (result.type === 'cancel') return;

      const content = await FileSystem.readAsStringAsync(result.uri);
      const parsed = JSON.parse(content);

      if (!parsed || !Array.isArray(parsed.materials) || !Array.isArray(parsed.dispatches)) {
        Alert.alert('Invalid File', 'Selected file is not a valid backup.');
        return;
      }

      await saveData('materials', parsed.materials);
      await saveData('dispatches', parsed.dispatches);
      Alert.alert('Success', 'Backup restored successfully.');
      close();
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to restore backup.');
    }
  };

  return (
    <View>
      <TouchableOpacity onPress={open} style={style} accessibilityLabel={label}>
        <Ionicons name={iconName} size={size} color={color} />
      </TouchableOpacity>

      <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          <View style={styles.modal}>
            <Text style={styles.title}>{label}</Text>

            <TouchableOpacity style={styles.action} onPress={handleBackup}>
              <Text style={styles.actionText}>📤 Backup Data</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.action} onPress={handleRestore}>
              <Text style={styles.actionText}>📥 Restore Data</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.action, styles.close]} onPress={close}>
              <Text style={styles.actionText}>✖ Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  modal: { width: '80%', backgroundColor: '#fff', borderRadius: 12, padding: 18 },
  title: { fontSize: 18, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  action: { backgroundColor: '#007bff', borderRadius: 8, paddingVertical: 12, paddingHorizontal: 14, marginVertical: 6 },
  actionText: { color: '#fff', fontWeight: '600', textAlign: 'center' },
  close: { backgroundColor: '#6c757d' },
});
