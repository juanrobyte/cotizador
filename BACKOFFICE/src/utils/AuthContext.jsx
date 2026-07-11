import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import * as api from "../services/api";

const AuthContext = createContext(null);

const STORAGE_KEY = "backoffice_auth";

function safeParse(json) {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // bootstrap from localStorage
  useEffect(() => {
    const saved = safeParse(localStorage.getItem(STORAGE_KEY) || "");
    if (saved?.token) {
      setToken(saved.token);
      setUser(saved.user || null);
    }
    setLoading(false);
  }, []);

  // validate token (best effort)
  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!token) return;

      try {
        const data = await api.me(token);
        if (!cancelled) {
          setUser(data?.user || data?.data?.user || data?.usuario || null);
        }
      } catch (err) {
        console.error("Error validando sesión:", err);

        // Solo cerrar sesión si de verdad el token es inválido
        if (err?.status === 401 || err?.status === 403) {
          if (!cancelled) {
            setToken(null);
            setUser(null);
            localStorage.removeItem(STORAGE_KEY);
          }
        }
        // Si es 500, no borres la sesión
      }
    }

    run();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const value = useMemo(() => {
    return {
      token,
      user,
      loading,
      isAuthed: Boolean(token),
      async signIn(email, password) {
        const data = await api.login(email, password);
        if (!data?.token) throw new Error("El backend no devolvió token");
        setToken(data.token);
        setUser(data.user || null);
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ token: data.token, user: data.user || null }),
        );
        return data;
      },
      async signOut() {
        try {
          if (token) await api.logout(token);
        } finally {
          setToken(null);
          setUser(null);
          localStorage.removeItem(STORAGE_KEY);
        }
      },
    };
  }, [token, user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
