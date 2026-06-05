import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  itemsPerPage?: number;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage = 10,
}) => {
  if (totalPages <= 1) return null;

  const startRange = (currentPage - 1) * itemsPerPage + 1;
  const endRange = totalItems ? Math.min(currentPage * itemsPerPage, totalItems) : 0;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 py-2">
      {totalItems !== undefined && (
        <span className="text-xs text-gray-500 dark:text-gray-400">
          Mostrando entre <strong className="font-semibold text-gray-700 dark:text-gray-300">{startRange}</strong> a{" "}
          <strong className="font-semibold text-gray-700 dark:text-gray-300">{endRange}</strong> de/um total de{" "}
          <strong className="font-semibold text-gray-700 dark:text-gray-300">{totalItems}</strong> registros
        </span>
      )}
      <div className="flex items-center gap-1.5 ml-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          icon={<ChevronLeft className="w-4 h-4" />}
        >
          Anterior
        </Button>
        <span className="px-3 py-1 text-xs font-semibold rounded-md bg-gray-50 dark:bg-slate-800 border dark:border-slate-700 text-gray-700 dark:text-gray-300">
          Página {currentPage} de {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          icon={<ChevronRight className="w-4 h-4" />}
        >
          Próxima
        </Button>
      </div>
    </div>
  );
};
