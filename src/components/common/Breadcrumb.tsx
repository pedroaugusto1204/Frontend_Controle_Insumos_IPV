import React from "react";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbProps {
  items: { label: string; active?: boolean }[];
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items }) => {
  return (
    <nav className="flex mb-4 overflow-x-auto whitespace-nowrap py-1" aria-label="Breadcrumb" id="app-breadcrumb">
      <ol className="inline-flex items-center space-x-1.5 md:space-x-2 text-xs md:text-sm">
        <li className="inline-flex items-center">
          <span className="inline-flex items-center text-gray-400 dark:text-slate-500">
            <Home className="w-3.5 h-3.5 mr-1" />
            TonerFlow
          </span>
        </li>
        {items.map((item, index) => (
          <li key={item.label} className="inline-flex items-center">
            <ChevronRight className="w-3.5 h-3.5 text-gray-300 dark:text-slate-650 mx-1 flex-shrink-0" />
            <span
              className={`font-medium ${
                item.active
                  ? "text-teal-600 dark:text-teal-400 font-semibold"
                  : "text-gray-500 dark:text-gray-400"
              }`}
            >
              {item.label}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
};
