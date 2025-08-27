import React, { useEffect } from "react";
import { View, Text } from "react-native";
import { useAuth } from "../context/AuthContext";

export default function RequireRole({ routeName, navigation, children }) {
  const { canOpen } = useAuth();

  useEffect(() => {
    if (!canOpen(routeName)) navigation?.replace?.("Home");
  }, [routeName, canOpen, navigation]);

  if (!canOpen(routeName)) {
    return (
      <View style={{ flex:1, alignItems:"center", justifyContent:"center", padding:16 }}>
        <Text>You do not have permission to view this screen.</Text>
      </View>
    );
  }
  return children;
}
