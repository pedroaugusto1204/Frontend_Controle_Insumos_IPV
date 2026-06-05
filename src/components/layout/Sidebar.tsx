import React from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  LayoutDashboard,
  Printer,
  FileText,
  Repeat,
  Settings,
  Package,
  X,
  ShieldAlert,
  Truck,
  ClipboardList
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();

  const menuItems = [
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: <LayoutDashboard className="w-5 h-5 animate-pulse" />
    },
    {
      label: "Estoque",
      path: "/estoque",
      icon: <Package className="w-5 h-5" />
    },
    {
      label: "Aguardando Entrega",
      path: "/aguardando-entrega",
      icon: <Truck className="w-5 h-5 text-amber-400" />
    },
    {
      label: "Movimentações",
      path: "/movimentacoes",
      icon: <Repeat className="w-5 h-5" />
    },
    {
      label: "Impressoras",
      path: "/impressoras",
      icon: <Printer className="w-5 h-5" />
    },
    {
      label: "Relatórios",
      path: "/relatorios",
      icon: <FileText className="w-5 h-5" />
    },
    {
      label: "Configurações",
      path: "/configuracoes",
      icon: <Settings className="w-5 h-5" />
    }
  ];

  const sidebarClasses = `
    fixed top-0 bottom-0 left-0 z-50 flex flex-col w-64 bg-slate-900 text-slate-100 border-r border-slate-800 transition-transform duration-300 transform 
    lg:translate-x-0 lg:static lg:h-auto
    ${isOpen ? "translate-x-0" : "-translate-x-full"}
  `;

  return (
    <>
      {/* Mobile Backdrop overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-45 bg-slate-950/60 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside className={sidebarClasses}>
        {/* Header Branding */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center font-extrabold text-white text-base font-mono">
              TF
            </div>
            <span className="text-sm font-bold font-mono tracking-wider text-slate-200">TONERFLOW ESTOQUE</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 lg:hidden cursor-pointer"
            title="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card inside Sidebar Sidebar */}
        <div className="px-5 py-4 border-b border-slate-800/60 bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-sm">
              {user?.name ? user.name[0].toUpperCase() : "U"}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-slate-105 truncate">{user?.name}</p>
              <p className="text-[10px] text-slate-400 font-semibold truncate uppercase tracking-widest">{user?.role}</p>
            </div>
          </div>
        </div>

        {/* NAV list */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-teal-600 text-white shadow-md shadow-teal-600/10"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-150"
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer info/license */}
        <div className="p-4 border-t border-slate-800 text-[10px] text-slate-500 space-y-1 text-center bg-slate-950">
          <p>© 2026 TonerFlow Inc.</p>
          <p className="font-mono text-[9px] text-slate-600">Conectado sob TLS Seguro</p>
        </div>
      </aside>
    </>
  );
};
