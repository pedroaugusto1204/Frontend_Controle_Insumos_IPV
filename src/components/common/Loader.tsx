import React from "react";

interface LoaderProps {
  size?: "sm" | "md" | "lg";
  contrast?: boolean;
}

export const Loader: React.FC<LoaderProps> = ({ size = "md", contrast = false }) => {
  const sizeClasses = {
    sm: "w-4 h-4 border-2",
    md: "w-8 h-8 border-3",
    lg: "w-12 h-12 border-4",
  };

  return (
    <div className="flex items-center justify-center py-4" id="loading-spinner">
      <div
        className={`animate-spin rounded-full border-t-transparent ${sizeClasses[size]} ${
          contrast ? "border-white" : "border-teal-600 dark:border-teal-400"
        }`}
      />
    </div>
  );
};

export const FullPageLoader: React.FC = () => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gray-50/80 dark:bg-slate-950/80 backdrop-blur-sm">
      <Loader size="lg" />
      <span className="mt-4 text-sm font-medium tracking-wide text-gray-500 dark:text-gray-400">
        Carregando sistema...
      </span>
    </div>
  );
};
