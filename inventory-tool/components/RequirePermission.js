import { View } from "react-native";
import { useAuth } from "../context/AuthContext";

export default function RequirePermission(props) {
  const auth = useAuth();
  const canOpen = auth && auth.canOpen;
  const allowed = canOpen ? canOpen(props.feature) : false;

  if (!allowed) return <View />;
  return <View style={{}}>{props.children}</View>;
}
