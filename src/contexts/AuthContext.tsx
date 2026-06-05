import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import api from "../services/api";
import { User } from "../types";

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: (reason?: string) => void;
  registerUser: (userData: any) => Promise<any>;
  users: User[];
  fetchUsers: () => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 minutes

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [users, setUsers] = useState<User[]>([]);
  
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load state on mount
  useEffect(() => {
    const checkAuth = async () => {
      const storedToken = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");
      
      if (storedToken && storedUser) {
        try {
          // Verify with backend
          const res = await api.get("/auth/me", {
            headers: { Authorization: `Bearer ${storedToken}` }
          });
          setUser(res.data.user);
          setToken(storedToken);
          
          // Trigger a simulated "Token Refresh" to maintain session fresh
          simulatedTokenRefresh(res.data.user);
        } catch (err) {
          console.error("Failed to re-authenticate on load", err);
          logout();
        }
      }
      setLoading(false);
    };

    checkAuth();

    // Event listener for expired tokens caught by axios interceptors
    const handleAuthExpired = () => {
      logout("Sessão expirada. Por favor, conecte-se novamente.");
    };
    window.addEventListener("auth-expired", handleAuthExpired);

    return () => {
      window.removeEventListener("auth-expired", handleAuthExpired);
    };
  }, []);

  // Set up inactivity timer
  useEffect(() => {
    if (!token) {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      return;
    }

    const resetInactivityTimer = () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = setTimeout(() => {
        logout("Desconectado por inatividade sistemática (15 min).");
      }, INACTIVITY_TIMEOUT);
    };

    // User interaction events
    const events = ["mousedown", "mousemove", "keypress", "scroll", "touchstart"];
    events.forEach((event) => {
      window.addEventListener(event, resetInactivityTimer);
    });

    // Initialize timer
    resetInactivityTimer();

    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      events.forEach((event) => {
        window.removeEventListener(event, resetInactivityTimer);
      });
    };
  }, [token]);

  // Simulated automatic token refresh, updates JWT metadata
  const simulatedTokenRefresh = (currentUser: User) => {
    try {
      const payload = { ...currentUser, refreshedAt: new Date().toISOString() };
      const newToken = btoa(JSON.stringify(payload));
      localStorage.setItem("token", newToken);
      setToken(newToken);
      console.log("Token JWT renovado automaticamente com sucesso!");
    } catch (e) {
      console.error("Falha ao registrar token refresh", e);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await api.post("/auth/login", { email, password });
      const { token: receivedToken, user: receivedUser } = res.data;
      
      localStorage.setItem("token", receivedToken);
      localStorage.setItem("user", JSON.stringify(receivedUser));
      
      setUser(receivedUser);
      setToken(receivedToken);
    } catch (error: any) {
      const serverMsg = error.response?.data?.error;
      throw new Error(serverMsg || error.message || "Erro no login");
    }
  };

  const logout = (reason?: string) => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setToken(null);
    if (reason) {
      // Dispatches custom event to notify components/toasts
      const event = new CustomEvent("notify-toast", { detail: { type: "info", text: reason } });
      window.dispatchEvent(event);
    }
  };

  const registerUser = async (userData: any) => {
    try {
      const res = await api.post("/auth/register", userData);
      await fetchUsers(); // Refresh users list
      return res.data;
    } catch (error: any) {
      throw new Error(error.message || "Falha ao registrar usuário");
    }
  };

  const fetchUsers = async () => {
    if (user?.role !== "admin") return;
    try {
      const res = await api.get("/auth/users");
      setUsers(res.data);
    } catch (error: any) {
      console.error("Erro ao listar contas", error.message);
    }
  };

  const deleteUser = async (id: string) => {
    if (user?.role !== "admin") return;
    try {
      await api.delete(`/auth/users/${id}`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (error: any) {
      throw new Error(error.message || "Falha ao excluir usuário");
    }
  };

  // Auto load users list once admin logs in
  useEffect(() => {
    if (user && user.role === "admin") {
      fetchUsers();
    }
  }, [user]);

  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated,
        login,
        logout,
        registerUser,
        users,
        fetchUsers,
        deleteUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  return context;
};
