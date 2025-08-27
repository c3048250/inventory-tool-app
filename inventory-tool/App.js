import AppNavigation from "./navigation/AppNavigator";
import { AuthProvider } from "./context/AuthContext";

export default function App() {
  return (
    <AuthProvider>
        <AppNavigation />
    </AuthProvider>
  );
}