import React, { Dispatch, SetStateAction } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../ui/button";

type pageInfoType = {
    totalItems: number,
    totalPages: number,
    currentPage: number,
    limit: string
};

type pageTypes = {
    setPage: Dispatch<SetStateAction<number>>,
    pageInfo: pageInfoType
};

const Pagination = ({ setPage, pageInfo }: pageTypes) => {
    const totalPages = Math.max(1, Number(pageInfo?.totalPages || 1));
    const currentPage = Math.max(1, Number(pageInfo?.currentPage || 1));

    return (
        <div className="mt-4 pt-5 border-t border-slate-100 flex items-center justify-between w-full mb-8">
            <div className="w-28 flex justify-start">
                <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, (p as number) - 1))}
                    className="rounded-full border-slate-200 hover:border-slate-300 font-semibold text-xs text-slate-700 px-4 py-1.5 h-9 transition-all flex items-center gap-1.5 shadow-2xs bg-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                    <ChevronLeft className="w-4 h-4" />
                    Prev
                </Button>
            </div>

            <span className="text-xs sm:text-sm font-medium text-slate-600 bg-slate-100/90 border border-slate-200/60 px-4 py-1.5 rounded-full shadow-2xs">
                Page <span className="text-slate-900 font-bold">{currentPage}</span> of{" "}
                <span className="text-slate-900 font-bold">{totalPages}</span>
            </span>

            <div className="w-28 flex justify-end">
                <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, (p as number) + 1))}
                    className="rounded-full border-slate-200 hover:border-slate-300 font-semibold text-xs text-slate-700 px-4 py-1.5 h-9 transition-all flex items-center gap-1.5 shadow-2xs bg-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                    Next
                    <ChevronRight className="w-4 h-4" />
                </Button>
            </div>
        </div>
    );
};

export default Pagination;