import React from "react";

interface BadgeProps {
  color?: "green" | "yellow" | "red" | "blue" | "gray";
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({ color = "gray", children }) => {
  const styles = {
    green: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/60",
    yellow: "bg-amber-50 text-amber-800 border-amber-250 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/60",
    red: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/60",
    blue: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/60",
    gray: "bg-gray-50 text-gray-800 border-gray-200 dark:bg-slate-900 dark:text-gray-300 dark:border-slate-800",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${styles[color]}`}
    >
      {children}
    </span>
  );
};
