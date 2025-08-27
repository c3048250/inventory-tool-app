import React, { useMemo } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from '../screens/HomeScreen';
import AddMaterialScreen from '../screens/AddMaterialScreen';
import DispatchScreen from '../screens/DispatchScreen';
import ReportScreen from '../screens/ReportScreen';
import InventoryLogScreen from '../screens/InventoryLogScreen';
import MaterialListScreen from '../screens/MaterialScreenList';
import EditMaterialScreen from '../screens/EditMaterialScreen';
import ReceiveMaterialScreen from '../screens/ReceiveMaterialScreen';
import ProfitLossScreen from '../screens/ProfitLossScreen';
import MaterialDetailScreen from '../screens/MaterialDetailScreen';
import LoginScreen from '../screens/LoginScreen';
import CreateUserScreen from '../screens/CreateUserScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import RequireRole from '../components/RequireRole';
import BackupRestoreButton from '../components/BackupRestoreButton';

import { AuthProvider, useAuth } from '../context/AuthContext';
import ProjectsStack from './ProjectStack';

const Stack = createNativeStackNavigator();

function AppStack() {
  const { session } = useAuth();
  const role = session && session.user ? session.user.role : null;

 
  const initialRoute = useMemo(() => {
    if (role === 'Admin' || role === 'ProjectManager') return 'Projects';
    return 'Home';
  }, [role]);

  const wrap = (name, Comp) => (props) => (
    <RequireRole routeName={name} navigation={props.navigation}>
      <Comp {...props} />
    </RequireRole>
  );

  return (
    <Stack.Navigator
      initialRouteName={initialRoute}
      screenOptions={{
        headerShown: true,
        headerTitleAlign: 'center',
        headerStyle: { backgroundColor: '#f4511e' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      
      <Stack.Screen name="Projects" component={ProjectsStack} options={{ headerShown: false }} />

     
      <Stack.Screen name="Home" component={wrap('Dashboard', HomeScreen)} options={{ title: 'Inventory Dashboard', headerBackVisible: false }} />
      <Stack.Screen name="AddMaterial" component={wrap('AddMaterial', AddMaterialScreen)} options={{ title: 'Add Material' }} />
      <Stack.Screen name="Receive" component={wrap('Receive', ReceiveMaterialScreen)} options={{ title: 'Receive Material' }} />
      <Stack.Screen name="InventoryLog" component={wrap('InventoryLog', InventoryLogScreen)} options={{ title: 'Inventory' }} />
      <Stack.Screen name="Dispatch" component={wrap('Dispatch', DispatchScreen)} options={{ title: 'Dispatch Material' }} />
      <Stack.Screen name="Report" component={wrap('Report', ReportScreen)} options={{ title: 'Reports' }} />
      <Stack.Screen name="Materials" component={wrap('Materials', MaterialListScreen)} options={{ title: 'Material List' }} />
      <Stack.Screen name="EditMaterial" component={wrap('EditMaterial', EditMaterialScreen)} options={{ title: 'Edit Material' }} />
      <Stack.Screen name="MaterialDetail" component={wrap('MaterialDetail', MaterialDetailScreen)} options={{ title: 'Material Details' }} />
      <Stack.Screen name="Profitloss" component={wrap('Profitloss', ProfitLossScreen)} options={{ title: 'Profit & Loss' }} />
      <Stack.Screen name="CreateUser" component={wrap('CreateUser', CreateUserScreen)} options={{ title: 'Create User' }} />
      <Stack.Screen name="ChangePassword" component={wrap('ChangePassword', ChangePasswordScreen)} options={{ title: 'Change Password' }} />
      <Stack.Screen name="BackupRestore" component={wrap('BackupRestore', BackupRestoreButton)} options={{ title: 'Backup/Restore' }} />
    </Stack.Navigator>
  );
}

function RootNavigator() {
  const { session, loading } = useAuth();
  if (loading) return null;

  return (
    <NavigationContainer>
      {session && session.token ? (
        <AppStack />
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}

export default function AppNavigator() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
