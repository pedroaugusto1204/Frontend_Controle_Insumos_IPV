import React, { useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 dark:threads-bg font-sans" id="app-layout-root">
      {/* Sidebar Panel */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Container */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Header toolbar */}
        <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />

        {/* Scrollable Layout Context */}
        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 bg-slate-50 dark:bg-slate-950 dark:threads-bg">
          <div className="max-w-7xl mx-auto h-full flex flex-col">
            {children}
          </div>
        </main>
      </div>

      {/* Modern localized alerts notification portal */}
      <ToastContainer
        aria-label="Notificações"
        position="top-right"
        autoClose={3500}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
    </div>
  );
};
