import React, { forwardRef } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> {
  label?: string;
  error?: string;
  as?: "input" | "select" | "textarea";
  options?: { value: string; label: string }[];
  icon?: React.ReactNode;
}

export const Input = forwardRef<any, InputProps>(
  ({ label, error, as = "input", options, icon, className = "", id, ...props }, ref) => {
    const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;

    const baseInputStyle =
      "block w-full rounded-lg border bg-white px-3 py-2 text-sm transition-all duration-200 outline-none focus:ring-2 focus:ring-teal-500/20 disabled:cursor-not-allowed disabled:bg-gray-100 dark:bg-slate-900 dark:disabled:bg-slate-800 focus:border-teal-500";

    const errorStyle = error
      ? "border-red-500 text-red-900 focus:ring-red-200 focus:border-red-500 dark:border-red-700"
      : "border-gray-300 dark:border-slate-700 text-gray-900 dark:text-gray-100";

    const renderField = () => {
      const paddingClass = icon ? "pl-10" : "";
      const fieldStyle = `${baseInputStyle} ${errorStyle} ${paddingClass} ${className}`;

      if (as === "select") {
        return (
          <select id={inputId} ref={ref} className={fieldStyle} {...(props as any)}>
            {options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );
      }

      if (as === "textarea") {
        return (
          <textarea id={inputId} ref={ref} className={fieldStyle} rows={3} {...(props as any)} />
        );
      }

      return (
        <input id={inputId} ref={ref} className={fieldStyle} {...(props as any)} />
      );
    };

    return (
      <div className="w-full text-left">
        {label && (
          <label htmlFor={inputId} className="block mb-1.5 text-xs font-semibold tracking-wide text-gray-500 dark:text-gray-400 capitalize">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400 dark:text-slate-500">
              {icon}
            </div>
          )}
          {renderField()}
        </div>
        {error && (
          <span className="block mt-1 text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
