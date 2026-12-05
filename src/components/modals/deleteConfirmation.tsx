import React from "react";
import { AlertTriangle } from "lucide-react";
import { useModal } from "../../context/modalProvider";
import { Button } from "../ui/button";

const DeleteConfirmation = ({
    parameters,
}: {
    parameters: {
        header: string;
        description: string;
        fn: () => void;
        actionBtn?: string;
        outlineBtn?: boolean;
    };
}) => {
    const { closeModal } = useModal();
    const isWarning = Boolean(parameters?.outlineBtn);

    return (
        <div className="flex flex-col items-center text-center gap-5 max-w-[440px] mx-auto py-4 px-2">
            <div
                className={`w-16 h-16 rounded-full flex items-center justify-center ${
                    isWarning
                        ? "bg-amber-50 text-amber-600 ring-8 ring-amber-50/60"
                        : "bg-rose-50 text-rose-600 ring-8 ring-rose-50/60"
                }`}
            >
                <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900 leading-snug">
                    {parameters?.header || "Are you sure?"}
                </h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                    {parameters?.description || "This action cannot be undone."}
                </p>
            </div>

            <div className="flex items-center justify-center gap-3 w-full pt-1">
                <Button
                    type="button"
                    variant="outline"
                    onClick={closeModal}
                    className="flex-1 rounded-full h-10 border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                    No, Keep it
                </Button>
                <Button
                    type="button"
                    variant={isWarning ? "default" : "destructive"}
                    onClick={() => {
                        parameters?.fn();
                        closeModal();
                    }}
                    className={`flex-1 rounded-full h-10 font-semibold cursor-pointer ${
                        isWarning ? "" : "bg-rose-600 hover:bg-rose-700 text-white"
                    }`}
                >
                    {parameters?.actionBtn ?? "Yes, Delete"}
                </Button>
            </div>
        </div>
    );
};

export default DeleteConfirmation;