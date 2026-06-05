import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { Sun, Moon, Bell, LogOut, Menu, Shield, AlertTriangle, Check } from "lucide-react";
import api from "../../services/api";
import { Product } from "../../types";

interface HeaderProps {
  onMenuToggle: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuToggle }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<{ id: string; text: string; subtext: string; read: boolean; type: "alert" | "info" }[]>([]);

  // Periodically check stock for notifications
  const checkInventoryAlerts = async () => {
    try {
      const res = await api.get("/products");
      const products: Product[] = res.data;
      const lowStockProducts = products.filter((p) => p.stock <= p.minStock);
      
      const alerts = lowStockProducts.map((p) => ({
        id: `alert-${p.id}`,
        text: `Estoque baixo: ${p.name}`,
        subtext: `Saldo atual: ${p.stock} un. (Mínimo: ${p.minStock} un.)`,
        read: false,
        type: "alert" as const
      }));

      setNotifications(alerts);
    } catch {
      // Offline fallback alert
      setNotifications([]);
    }
  };

  useEffect(() => {
    checkInventoryAlerts();
    // Poll alerts every 60s
    const interval = setInterval(checkInventoryAlerts, 60000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between h-16 px-6 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 shadow-xs">
      {/* Mobile Toggle & App Branding */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
          title="Alternar Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-baseline gap-1.5">
          <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-teal-500 to-indigo-500 bg-clip-text text-transparent select-none font-sans">
            Toner<span className="font-light">Flow</span>
          </span>
          <span className="hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-400 font-mono">
            V1.0
          </span>
        </div>
      </div>

      {/* Main Settings/Profile Actions */}
      <div className="flex items-center gap-4">
        {/* Toggle Theme */}
        <button
          onClick={toggleTheme}
          className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer hover:scale-105"
          title={theme === "light" ? "Modo Escuro" : "Modo Claro"}
        >
          {theme === "light" ? <Moon className="w-4.5 h-4.5" /> : <Sun className="w-4.5 h-4.5 text-yellow-400" />}
        </button>

        {/* Notifications Center Card */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer relative"
            title="Centro de Alertas"
          >
            <Bell className="w-4.5 h-4.5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 inline-flex items-center justify-center px-1.5 py-0.5 text-[9px] font-bold leading-none transform translate-x-1/2 -translate-y-1/2 bg-red-500 text-white rounded-full animate-pulse border-2 border-white dark:border-slate-900">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-white dark:bg-slate-900 rounded-xl shadow-xl py-2 border border-gray-200 dark:border-slate-800 z-50">
              <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 dark:border-slate-800">
                <span className="text-xs font-bold font-mono text-gray-700 dark:text-gray-300">CENTRO DE ALERTAS</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="flex items-center gap-1 text-[10px] text-teal-600 dark:text-teal-450 hover:underline cursor-pointer"
                  >
                    <Check className="w-3 h-3" /> Marcar lidas
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-gray-400">
                    Nenhum alerta de estoque baixo detectado. Seu estoque está regular!
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`px-4 py-3 border-b border-gray-50 dark:border-slate-800/60 last:border-0 flex gap-3 ${
                        notif.read ? "opacity-60" : "bg-teal-500/5 dark:bg-teal-500/10"
                      }`}
                    >
                      <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">{notif.text}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{notif.subtext}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Card */}
        {user && (
          <div className="flex items-center gap-2 border-l border-gray-200 dark:border-slate-800 pl-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-gray-900 dark:text-white leading-tight flex items-center justify-end gap-1">
                {user.role === "admin" && <Shield className="w-3 h-3 text-teal-600" title="Administrador" />}
                {user.name}
              </p>
              <p className="text-[10px] text-gray-400 uppercase font-semibold font-mono tracking-wide">{user.role}</p>
            </div>
            
            <button
              onClick={() => logout("Logout efetuado com sucesso.")}
              className="p-2 text-gray-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all cursor-pointer"
              title="Desconectar do Sistema"
            >
              <LogOut className="w-4.5 h-4.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
