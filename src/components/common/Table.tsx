import React from "react";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

export interface ColumnHeader {
  label: string;
  key?: string;
  sortable?: boolean;
}

interface TableProps {
  headers: ColumnHeader[];
  sortKey?: string;
  sortOrder?: "asc" | "desc";
  onSort?: (key: string) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  children: React.ReactNode;
}

export const Table: React.FC<TableProps> = ({
  headers,
  sortKey,
  sortOrder,
  onSort,
  isLoading = false,
  emptyMessage = "Nenhum resultado encontrado.",
  children,
}) => {
  return (
    <div className="w-full overflow-hidden border border-gray-200 dark:border-slate-800 rounded-xl" id="app-table-wrapper">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400 border-collapse">
          <thead className="text-xs text-gray-700 bg-gray-50 dark:bg-slate-900/40 dark:text-gray-400 capitalize font-mono border-b border-gray-150 dark:border-slate-800">
            <tr>
              {headers.map((header, index) => {
                const isSorted = sortKey && header.key === sortKey;
                const canSort = header.sortable && header.key && onSort;

                return (
                  <th
                    key={header.label + "-" + index}
                    scope="col"
                    className={`px-5 py-3.5 select-none ${canSort ? "cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800" : ""}`}
                    onClick={() => canSort && onSort(header.key!)}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold tracking-wider">{header.label}</span>
                      {canSort && (
                        <span className="text-gray-400">
                          {isSorted ? (
                            sortOrder === "asc" ? (
                              <ArrowUp className="w-3.5 h-3.5 text-teal-600" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 text-teal-600" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5" />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900">
            {isLoading ? (
              <tr>
                <td colSpan={headers.length} className="px-5 py-10 text-center">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="animate-spin rounded-full border-2 border-teal-600 border-t-transparent w-6 h-6" />
                    <span className="text-xs font-medium text-gray-400">Buscando dados no estoque...</span>
                  </div>
                </td>
              </tr>
            ) : React.Children.count(children) === 0 ? (
              <tr>
                <td colSpan={headers.length} className="px-5 py-12 text-center text-gray-400 dark:text-gray-500 font-medium">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              children
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
