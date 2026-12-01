import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listUserReportsApi, reviewUserReportApi } from "../../actions/userManagement";
import { Button } from "../ui/button";
import { toast } from "../../custom-hooks/use-toast";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Flag,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Eye,
  ShieldAlert,
} from "lucide-react";

const STATUS_TABS = [
  { label: "All Reports", value: "ALL" },
  { label: "Pending Review", value: "PENDING" },
  { label: "Warned", value: "WARNED" },
  { label: "Dismissed", value: "DISMISSED" },
];

const REASON_LABELS: Record<string, string> = {
  scam: "Suspected scam or fraud",
  harassment: "Harassment or abusive language",
  spam: "Spam or unwanted solicitation",
  inappropriate: "Inappropriate content",
  other: "Other",
};

const getStatusBadge = (status?: string) => {
  const s = String(status || "PENDING").toUpperCase();
  if (s === "WARNED") {
    return "bg-rose-50 text-rose-700 border border-rose-200";
  }
  if (s === "DISMISSED") {
    return "bg-slate-100 text-slate-600 border border-slate-200";
  }
  return "bg-amber-50 text-amber-700 border border-amber-200";
};

export default function UserReports() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const limit = 10;

  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [warningMessage, setWarningMessage] = useState("");
  const [adminNote, setAdminNote] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-user-reports", statusFilter, page],
    queryFn: () => listUserReportsApi({ page, limit, status: statusFilter }),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const { mutate: reviewReport, isPending: isReviewing } = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { action: "WARN" | "DISMISS"; warning_message?: string; admin_note?: string };
    }) => reviewUserReportApi(id, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin-user-reports"] });
      setSelectedReport(null);
      setWarningMessage("");
      setAdminNote("");
      toast({
        title: "Review Completed",
        description: res?.message || "Report updated successfully.",
        variant: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Action Failed",
        description: err?.response?.data?.message || "Could not review report.",
        variant: "error",
      });
    },
  });

  const openReviewModal = (report: any) => {
    const reasonText = REASON_LABELS[report?.reason] || report?.reason || "inappropriate behavior";
    setSelectedReport(report);
    setWarningMessage(
      report?.warning_message ||
        `Official Warning: Your recent chat activity was reported for "${reasonText}" and verified by RentMatch moderation. Please adhere to our community guidelines to avoid account suspension.`
    );
    setAdminNote(report?.admin_note || "");
  };

  const reports: any[] = data?.result ?? [];
  const pagination = data?.pagination ?? {
    totalItems: reports.length,
    totalPages: 1,
    currentPage: page,
    limit,
  };

  return (
    <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-xs p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                User Chat Reports
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Review reported conversations and send official warnings to violators.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === tab.value
                    ? "bg-[#1E3A8A] text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3 py-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="text-center py-14 bg-slate-50/70 rounded-2xl border border-slate-100">
            <Flag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-700">No reports found</h3>
            <p className="text-xs text-slate-500 mt-1">
              There are no user reports matching this filter.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4">Reported By</th>
                    <th className="py-3 px-4">Reported User</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Reported On</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 pl-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {reports.map((rep: any) => {
                    const reporterName =
                      `${rep?.reported_by?.first_name || ""} ${rep?.reported_by?.last_name || ""}`.trim() ||
                      rep?.reported_by?.email ||
                      "User";
                    const reportedName =
                      `${rep?.reported_user?.first_name || ""} ${rep?.reported_user?.last_name || ""}`.trim() ||
                      rep?.reported_user?.email ||
                      "User";
                    const isPending = rep?.status === "PENDING";

                    return (
                      <tr key={rep._id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 pr-4">
                          <div className="font-semibold text-slate-900">{reporterName}</div>
                          <div className="text-xs text-slate-500">
                            {rep?.reported_by?.email} ·{" "}
                            <span className="font-medium text-slate-600">{rep?.reported_by?.role}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{reportedName}</div>
                          <div className="text-xs text-slate-500">
                            {rep?.reported_user?.email} ·{" "}
                            <span className="font-medium text-rose-600">{rep?.reported_user?.role}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-medium text-slate-800 text-xs">
                            {REASON_LABELS[rep?.reason] || rep?.reason}
                          </div>
                          {rep?.details && (
                            <p className="text-xs text-slate-500 truncate mt-0.5" title={rep.details}>
                              {rep.details}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {rep?.createdAt
                            ? new Date(rep.createdAt).toLocaleDateString("en-GB", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusBadge(
                              rep?.status
                            )}`}
                          >
                            {rep?.status || "PENDING"}
                          </span>
                        </td>
                        <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                          <Button
                            type="button"
                            size="sm"
                            variant={isPending ? "default" : "outline"}
                            onClick={() => openReviewModal(rep)}
                            className={`rounded-full h-8 px-4 text-xs font-semibold cursor-pointer ${
                              isPending
                                ? "bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white"
                                : "border-slate-200 text-slate-700"
                            }`}
                          >
                            {isPending ? (
                              "Review"
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <Eye className="w-3.5 h-3.5" /> View
                              </span>
                            )}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination (10 per page) */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">
                  {(page - 1) * limit + 1}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-slate-700">
                  {Math.min(page * limit, pagination.totalItems)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-700">
                  {pagination.totalItems}
                </span>{" "}
                reports
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-full h-8 px-3 text-xs gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Previous
                </Button>
                <span className="text-xs font-medium text-slate-600 px-2">
                  Page {page} of {pagination.totalPages || 1}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= (pagination.totalPages || 1)}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages || 1, p + 1))}
                  className="rounded-full h-8 px-3 text-xs gap-1"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Review Report Modal */}
      <Dialog.Root
        open={Boolean(selectedReport)}
        onOpenChange={(open) => !open && setSelectedReport(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] translate-x-[-50%] translate-y-[-50%] w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white p-6 rounded-3xl shadow-2xl z-50 border border-slate-100">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <Dialog.Title className="text-base font-bold text-slate-900">
                    Review User Report
                  </Dialog.Title>
                  <p className="text-xs text-slate-500">
                    Verify the report and send an official warning notification if needed.
                  </p>
                </div>
              </div>
              <Dialog.Close asChild>
                <button className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </Dialog.Close>
            </div>

            {selectedReport && (
              <div className="py-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                      Reported By
                    </span>
                    <p className="font-bold text-slate-900 mt-0.5">
                      {`${selectedReport?.reported_by?.first_name || ""} ${selectedReport?.reported_by?.last_name || ""}`.trim() ||
                        selectedReport?.reported_by?.email}
                    </p>
                    <p className="text-slate-500">{selectedReport?.reported_by?.role}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                      Reported User
                    </span>
                    <p className="font-bold text-rose-700 mt-0.5">
                      {`${selectedReport?.reported_user?.first_name || ""} ${selectedReport?.reported_user?.last_name || ""}`.trim() ||
                        selectedReport?.reported_user?.email}
                    </p>
                    <p className="text-slate-500">{selectedReport?.reported_user?.role}</p>
                  </div>
                </div>

                <div className="bg-amber-50/60 border border-amber-100 rounded-xl p-3.5 text-xs space-y-1">
                  <p className="font-bold text-slate-800">
                    Reason: {REASON_LABELS[selectedReport?.reason] || selectedReport?.reason}
                  </p>
                  <p className="text-slate-600">
                    {selectedReport?.details?.trim() || "No additional details provided."}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Warning Notification Message (Sent to Reported User)
                  </label>
                  <textarea
                    rows={3}
                    disabled={selectedReport.status !== "PENDING"}
                    value={warningMessage}
                    onChange={(e) => setWarningMessage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 disabled:bg-slate-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Internal Admin Note (Optional)
                  </label>
                  <input
                    type="text"
                    disabled={selectedReport.status !== "PENDING"}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Notes for moderation log..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 disabled:bg-slate-50"
                  />
                </div>

                {selectedReport.status === "PENDING" ? (
                  <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isReviewing}
                      onClick={() =>
                        reviewReport({
                          id: selectedReport._id,
                          payload: { action: "DISMISS", admin_note: adminNote },
                        })
                      }
                      className="rounded-full px-4 h-9 text-xs gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Dismiss Report
                    </Button>
                    <Button
                      type="button"
                      disabled={isReviewing}
                      onClick={() =>
                        reviewReport({
                          id: selectedReport._id,
                          payload: {
                            action: "WARN",
                            warning_message: warningMessage,
                            admin_note: adminNote,
                          },
                        })
                      }
                      className="rounded-full px-5 h-9 text-xs bg-rose-600 hover:bg-rose-700 text-white gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isReviewing ? "Sending..." : "Verify & Send Warning"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                    <span>
                      Status:{" "}
                      <strong className="text-slate-800">{selectedReport.status}</strong>
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedReport(null)}
                      className="rounded-full px-5 h-8 text-xs"
                    >
                      Close
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
