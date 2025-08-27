import React, { useContext } from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';
import { AuthContext } from '../context/AuthContext';

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useContext(AuthContext);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome, {user?.username} ({user?.role})</Text>

      {/* Common to all */}
      <Button title="Add Material" onPress={() => navigation.navigate('AddMaterial')} />
      <Button title="Dispatch Material" onPress={() => navigation.navigate('Dispatch')} />
      <Button title="Reports" onPress={() => navigation.navigate('Report')} />

      {/* Role-based visibility */}
      {user?.role === 'admin' && (
        <View style={styles.section}>
          <Text style={styles.subTitle}>Admin Section</Text>
          <Text>- View all summaries</Text>
          <Text>- Manage reorder alerts</Text>
          <Text>- View profit/loss</Text>
        </View>
      )}

      {user?.role === 'secretary' && (
        <View style={styles.section}>
          <Text style={styles.subTitle}>Secretary Tools</Text>
          <Text>- Print summaries</Text>
          <Text>- Enter received stock</Text>
        </View>
      )}

      {user?.role === 'engineer' && (
        <View style={styles.section}>
          <Text style={styles.subTitle}>Engineer Tools</Text>
          <Text>- View site-specific stock</Text>
          <Text>- Log material dispatch</Text>
        </View>
      )}

      <View style={{ marginTop: 20 }}>
        <Button title="Logout" color="crimson" onPress={logout} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#fff' },
  title: { fontSize: 24, marginBottom: 20 },
  section: { marginTop: 20 },
  subTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 5 }
});
