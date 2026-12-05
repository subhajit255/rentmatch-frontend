import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import { CheckCircle2, XCircle, X } from "lucide-react";
import Icon from "../../icons/icon";
import { Button } from "../../ui/button";
import { MemberDetailType } from "@/src/types/memberTypes";
import { dateFormat } from "../../../lib/utils";
import { IMAGES } from "../../../assets/index";
import { reviewPmVerificationApi } from "../../../actions/userManagement";
import { toast } from "../../../custom-hooks/use-toast";


const MemberDetailsMid = ({ data, isLoading }: { data: MemberDetailType & Record<string, any>, isLoading: boolean }) => {
    const queryClient = useQueryClient();
    const [rejectOpen, setRejectOpen] = useState(false);
    const [rejectionReason, setRejectionReason] = useState("");

    const { mutate: reviewPm, isPending: isReviewing } = useMutation({
        mutationFn: (payload: { status: "APPROVED" | "REJECTED"; rejection_reason?: string }) =>
            reviewPmVerificationApi(String(data?._id || ""), payload),
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: ['member-details', data?._id] });
            queryClient.invalidateQueries({ queryKey: ['user_management'] });
            setRejectOpen(false);
            setRejectionReason("");
            toast({
                title: "Verification Updated",
                description: res?.message || "Property manager verification updated.",
                variant: "success",
            });
        },
        onError: (err: any) => {
            toast({
                title: "Action Failed",
                description: err?.response?.data?.message || "Could not update verification.",
                variant: "error",
            });
        },
    });

    const pv = data?.professional_verification || {};
    const pvStatus = String(pv?.status || "NOT_SUBMITTED").toUpperCase();

    const {
        first_name, 
        middle_name, 
        last_name, 
        email, 
        phone_number,
        role,
        gender,
        is_subscribe,
        member_id,
        updatedAt,
        date
    } = data;

    const fullLocation = [
        data?.address_line_1,
        data?.city,
        data?.state,
        data?.country
    ].filter(Boolean).join(", ");

    return <div className="w-full lg:w-[320px] shrink-0 flex flex-col rounded-2xl border border-slate-200/90 shadow-xs p-5 gap-5 font-sans bg-white">
        <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-primary w-fit cursor-pointer"
        >
            <Icon name="ArrowLeft" className="w-4 h-4" />
            Back
        </button>

        <div className="flex flex-col gap-3 items-center text-center">
            <div className="w-20 h-20 rounded-full ring-4 ring-slate-100 overflow-hidden">
                <img
                    src={data?.profile_image || IMAGES.user_img}
                    alt="profile"
                    className="w-full h-full rounded-full object-cover"
                />
            </div>
            <div className="space-y-1">
                <h3 className="font-bold text-lg text-slate-900">
                    {`${first_name ?? ""} ${middle_name ?? ""} ${last_name ?? ""}`.trim() || "Member"}
                </h3>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#2B52BA]">
                    {role ?? ""}
                </span>
                <div className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-1">
                    {member_id && <span className="font-medium">{member_id}</span>}
                    {member_id && gender && <span>•</span>}
                    {gender && <span className="capitalize">{String(gender).toLowerCase()}</span>}
                </div>
            </div>
        </div>

        <div className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
            <div className="py-3 flex items-center justify-between gap-3">
                <span className="text-slate-500 shrink-0">Email</span>
                <span className="font-medium text-slate-800 truncate" title={email}>{email || "—"}</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
                <span className="text-slate-500 shrink-0">Subscription</span>
                <span
                    className={`inline-flex px-2 py-0.5 rounded-full font-medium ${
                        is_subscribe
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                    }`}
                >
                    {is_subscribe ? "Active" : "Inactive"}
                </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
                <span className="text-slate-500 shrink-0">Joined</span>
                <span className="font-medium text-slate-800">{dateFormat(date) || "—"}</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
                <span className="text-slate-500 shrink-0">Phone</span>
                <span className="font-medium text-slate-800">{phone_number || "—"}</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
                <span className="text-slate-500 shrink-0">Last Active</span>
                <span className="font-medium text-[#2B52BA]">{dateFormat(updatedAt) || "—"}</span>
            </div>
            <div className="py-3 flex items-start justify-between gap-3">
                <span className="text-slate-500 shrink-0">Location</span>
                <span className="font-medium text-slate-800 text-right">{fullLocation || "—"}</span>
            </div>
        </div>

        <div className="-mt-2">

            {role === "PROPERTY MANAGER" && (
                <div className="mt-2 pt-3 border-t-2 border-black/10 space-y-2.5 text-xs">
                    <div className="font-semibold text-sm text-slate-900 text-center">
                        Professional Verification
                    </div>
                    <div className="flex justify-center">
                        <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full font-medium ${
                                pvStatus === "APPROVED"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : pvStatus === "SUBMITTED"
                                    ? "bg-amber-50 text-amber-800 border border-amber-200"
                                    : pvStatus === "REJECTED"
                                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                                    : "bg-slate-100 text-slate-600 border border-slate-200"
                            }`}
                        >
                            {pvStatus === "APPROVED"
                                ? "Approved"
                                : pvStatus === "SUBMITTED"
                                ? "Pending Approval"
                                : pvStatus === "REJECTED"
                                ? "Rejected"
                                : "Not Submitted"}
                        </span>
                    </div>

                    {pv?.state_or_territory && (
                        <div>
                            <span className="text-muted-foreground">State:</span>{" "}
                            <span className="font-medium text-slate-800">{pv.state_or_territory}</span>
                        </div>
                    )}
                    {pv?.professional_category && (
                        <div>
                            <span className="text-muted-foreground">Category:</span>{" "}
                            <span className="font-medium text-slate-800">{pv.professional_category}</span>
                        </div>
                    )}
                    {pv?.licence_number && (
                        <div>
                            <span className="text-muted-foreground">Licence No.:</span>{" "}
                            <span className="font-medium text-slate-800">{pv.licence_number}</span>
                        </div>
                    )}
                    {pv?.legal_name_on_register && (
                        <div>
                            <span className="text-muted-foreground">Legal Name:</span>{" "}
                            <span className="font-medium text-slate-800">{pv.legal_name_on_register}</span>
                        </div>
                    )}
                    {pv?.agency_trading_name_and_abn && (
                        <div>
                            <span className="text-muted-foreground">Agency / ABN:</span>{" "}
                            <span className="font-medium text-slate-800">{pv.agency_trading_name_and_abn}</span>
                        </div>
                    )}
                    {pv?.rejection_reason && (
                        <div className="text-rose-600">
                            <span className="font-semibold">Rejection Reason:</span> {pv.rejection_reason}
                        </div>
                    )}

                    <div className="flex gap-2 pt-1">
                        {pvStatus !== "APPROVED" && (
                            <Button
                                size="sm"
                                disabled={isReviewing}
                                className="flex-1 h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                                onClick={() => reviewPm({ status: "APPROVED" })}
                            >
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                                Approve
                            </Button>
                        )}
                        {pvStatus !== "REJECTED" && (
                            <Button
                                size="sm"
                                variant="outline"
                                disabled={isReviewing}
                                className="flex-1 h-8 text-xs border-rose-300 text-rose-700 hover:bg-rose-50 cursor-pointer"
                                onClick={() => setRejectOpen(true)}
                            >
                                <XCircle className="w-3.5 h-3.5 mr-1" />
                                Reject
                            </Button>
                        )}
                    </div>
                </div>
            )}

        </div>

        <Dialog.Root open={rejectOpen} onOpenChange={setRejectOpen}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/40 z-50" />
                <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-white rounded-xl shadow-xl border border-slate-200 p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <Dialog.Title className="text-lg font-semibold text-slate-900">
                            Reject Property Manager Verification
                        </Dialog.Title>
                        <Dialog.Close asChild>
                            <button type="button" className="text-slate-400 hover:text-slate-600 cursor-pointer">
                                <X className="w-5 h-5" />
                            </button>
                        </Dialog.Close>
                    </div>
                    <p className="text-sm text-slate-600">
                        Provide a reason for rejecting this agency verification request so the property manager can update and resubmit.
                    </p>
                    <textarea
                        rows={4}
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Enter rejection reason..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setRejectOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            disabled={isReviewing}
                            className="bg-rose-600 hover:bg-rose-700 text-white"
                            onClick={() => {
                                const reason = rejectionReason.trim();
                                if (!reason) {
                                    toast({
                                        title: "Reason Required",
                                        description: "Please provide a rejection reason.",
                                        variant: "error",
                                    });
                                    return;
                                }
                                reviewPm({ status: "REJECTED", rejection_reason: reason });
                            }}
                        >
                            {isReviewing ? "Rejecting..." : "Confirm Reject"}
                        </Button>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>

    </div>
}

export default MemberDetailsMid;