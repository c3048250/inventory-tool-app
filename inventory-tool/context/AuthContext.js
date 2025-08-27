// context/AuthContext.js
import React, { createContext, useContext, useEffect, useState, useMemo } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { authenticate, clearSession, initAuthStore, getSession } from "../utils/authLocal";
import { PERMISSIONS } from "./role";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);

  useEffect(() => {
    (async () => {
      await initAuthStore();      
      const s = await getSession();  
      setSession(s);
      setLoading(false);
    })();
  }, []);

  const login = async (creds) => {
    const s = await authenticate(creds);
    setSession(s);
    return s;
  };

  const logout = async () => {
    await clearSession();
    setSession(null);
  };

  const canOpen = (route) => {
    const role = session?.user?.role;
    return !!role && (PERMISSIONS[role] || []).includes(route);
  };

  const value = useMemo(() => ({ session, loading, login, logout, canOpen }), [session, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider/>");
  return ctx;
};
