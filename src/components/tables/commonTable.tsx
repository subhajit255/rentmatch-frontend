import React from "react";
import { flexRender, Table as TableInstance } from "@tanstack/react-table";
import { cn } from "../lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { SkeletonRow } from "./tableSkeleton";
// import { SkeletonRow } from "./loaders";

declare module '@tanstack/react-table' {
    interface ColumnMeta<TData extends unknown, TValue> {
        className?: string;
    }
}

const CommonTable = ({ table, isLoading = false }: { table: TableInstance<any>, isLoading?: boolean }) => {
    const rows = table.getRowModel().rows;
    const colCount = table.getAllColumns().length;

    return (
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
                <Table className="w-full border-collapse">
                    <TableHeader key="table-header">
                        {table.getHeaderGroups().map((headerGroup, i) => (
                            <TableRow
                                key={`table-header-row-${i}`}
                                className="bg-slate-50/90 border-b border-slate-200 hover:bg-slate-50/90"
                            >
                                {headerGroup.headers.map((header, indx) => (
                                    <TableHead
                                        key={`table-head-${i}-${indx}`}
                                        className={cn(
                                            "px-5 py-3.5 text-xs font-semibold text-slate-600 uppercase tracking-wider whitespace-nowrap",
                                            headerGroup.headers?.length > 1 && "last:text-center",
                                            header.column.columnDef.meta?.className
                                        )}
                                    >
                                        {flexRender(
                                            header.column.columnDef.header,
                                            header.getContext()
                                        )}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody className="divide-y divide-slate-100 text-sm text-slate-700">
                        {isLoading ? (
                            <SkeletonRow columnCount={colCount} rowCount={rows.length || 6} />
                        ) : rows.length === 0 ? (
                            <TableRow className="hover:bg-transparent">
                                <TableCell
                                    colSpan={colCount}
                                    className="px-5 py-12 text-center text-sm text-slate-500"
                                >
                                    No records found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            rows.map((row, index) => (
                                <TableRow
                                    key={`table-body-row-${index}`}
                                    className="bg-white hover:bg-slate-50/70 transition-colors border-b border-slate-100 last:border-b-0"
                                >
                                    {row.getVisibleCells().map((cell, indx) => (
                                        <TableCell
                                            key={`table-cell-${index}-${indx}`}
                                            className={cn(
                                                "px-5 py-3.5 align-middle text-sm text-slate-700",
                                                cell.column.columnDef.meta?.className
                                            )}
                                        >
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

export default CommonTable;