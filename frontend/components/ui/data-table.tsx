"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  className?: string;
  sortable?: boolean;
  render: (row: T) => ReactNode;
}

export interface DataTableSort {
  key: string;
  direction: "asc" | "desc";
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string | number;
  sort?: DataTableSort;
  onSortChange?: (key: string) => void;
  emptyState?: ReactNode;
  caption?: string;
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  sort,
  onSortChange,
  emptyState,
  caption,
}: DataTableProps<T>) {
  if (rows.length === 0 && emptyState) {
    return <div>{emptyState}</div>;
  }

  return (
    <Table>
      {caption && <caption className="sr-only">{caption}</caption>}
      <TableHeader>
        <TableRow>
          {columns.map((column) => {
            const active = sort?.key === column.key;
            const SortIcon = !active
              ? ArrowUpDown
              : sort.direction === "asc"
                ? ArrowUp
                : ArrowDown;

            return (
              <TableHead key={column.key} className={column.className}>
                {column.sortable && onSortChange ? (
                  <button
                    type="button"
                    onClick={() => onSortChange(column.key)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-sm transition-colors hover:text-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600",
                      active && "text-zinc-900",
                    )}
                  >
                    {column.header}
                    <SortIcon className="size-3.5" aria-hidden />
                  </button>
                ) : (
                  column.header
                )}
              </TableHead>
            );
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={getRowKey(row)}>
            {columns.map((column) => (
              <TableCell key={column.key} className={column.className}>
                {column.render(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
