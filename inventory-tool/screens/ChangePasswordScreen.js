import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert } from 'react-native';
import { changePassword, getCurrentUser } from '../utils/users';

export default function ChangePasswordScreen() {
  const [me, setMe] = useState(null);
  const [newPass, setNewPass] = useState('');
  const [confirm, setConfirm] = useState('');

  useEffect(() => { (async () => setMe(await getCurrentUser()))(); }, []);

  const onSave = async () => {
    if (!me) return;
    if (!newPass || newPass.length < 6) return Alert.alert('Weak', 'Use 6+ characters.');
    if (newPass !== confirm) return Alert.alert('Mismatch', 'Passwords do not match.');
    const ok = await changePassword(me.id, newPass);
    if (!ok) return Alert.alert('Error', 'Could not change password.');
    Alert.alert('Success', 'Password updated.');
    setNewPass(''); setConfirm('');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Change Password</Text>
      <Text style={styles.label}>New Password</Text>
      <TextInput style={styles.input} secureTextEntry value={newPass} onChangeText={setNewPass} />
      <Text style={styles.label}>Confirm Password</Text>
      <TextInput style={styles.input} secureTextEntry value={confirm} onChangeText={setConfirm} />
      <Button title="Save" onPress={onSave} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  label: { marginTop: 12, marginBottom: 6, fontWeight: '500' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 10 },
});
