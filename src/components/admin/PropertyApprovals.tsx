import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminPropertyListApi,
  adminVerifyPropertyApi,
} from "../../actions/property";
import { Button } from "../ui/button";
import { toast } from "../../custom-hooks/use-toast";
import { useSheet } from "../../context/sheetProvider";
import { IMAGES } from "../../assets";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Building2,
  CheckCircle2,
  XCircle,
  Eye,
  Search,
  ChevronLeft,
  ChevronRight,
  MapPin,
  X,
} from "lucide-react";

const STATUS_TABS = [
  { label: "All Properties", value: "ALL" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

const STATUS_META: Record<string, { label: string; className: string }> = {
  APPROVED: {
    label: "Approved",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-rose-50 text-rose-700 border border-rose-200",
  },
  SUBMITTED: {
    label: "Submitted",
    className: "bg-blue-50 text-blue-700 border border-blue-200",
  },
};

export default function PropertyApprovals() {
  const queryClient = useQueryClient();
  const { openSheet, setParameters: setDrawerParameters } = useSheet();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-property-approvals", statusFilter, searchQuery, page],
    queryFn: () =>
      adminPropertyListApi({
        page,
        limit,
        status: statusFilter,
        search: searchQuery || undefined,
      }),
    staleTime: 20 * 1000,
    refetchOnWindowFocus: false,
  });

  const { mutate: verifyProperty, isPending: isVerifying } = useMutation({
    mutationFn: ({
      propertyId,
      status,
      rejection_reason,
    }: {
      propertyId: string;
      status: "APPROVED" | "REJECTED" | "SUBMITTED";
      rejection_reason?: string;
    }) => adminVerifyPropertyApi(propertyId, status, rejection_reason),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin-property-approvals"] });
      queryClient.invalidateQueries({ queryKey: ["member-property-details"] });
      setRejectTarget(null);
      setRejectionReason("");
      toast({
        title: "Property Updated",
        description: res?.message || "Property verification status updated.",
        variant: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Update Failed",
        description:
          err?.response?.data?.message || "Could not update property status.",
        variant: "error",
      });
    },
  });

  const properties: any[] = data?.result?.data || [];
  const pagination = data?.result?.pagination || {
    total: 0,
    page: 1,
    totalPages: 1,
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  };

  const handleConfirmReject = () => {
    const reason = rejectionReason.trim();
    if (!reason) {
      toast({
        title: "Reason Required",
        description: "Please provide a reason before rejecting this property.",
        variant: "error",
      });
      return;
    }
    if (!rejectTarget?._id) return;
    verifyProperty({
      propertyId: rejectTarget._id,
      status: "REJECTED",
      rejection_reason: reason,
    });
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-primary" />
            Property Approvals &amp; Verification
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Accept or reject submitted properties. Only approved properties are
            visible to renters.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search property, suburb, owner..."
              className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 w-64"
            />
          </div>
          <Button type="submit" size="sm" variant="outline">
            Search
          </Button>
        </form>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatusFilter(tab.value);
              setPage(1);
            }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
              statusFilter === tab.value
                ? "bg-primary text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table / List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading properties...
          </div>
        ) : properties.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No properties found for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Property</th>
                  <th className="py-3.5 px-4">Owner</th>
                  <th className="py-3.5 px-4">Rent</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {properties.map((property) => {
                  const basic = property?.property_details?.basic || {};
                  const rent = property?.property_details?.rent_details || {};
                  const owner =
                    property?.property_owner || property?.created_by || {};
                  const images =
                    property?.property_details?.documents?.images || [];
                  const thumb = images[0]?.url || IMAGES.villa_image;
                  const weeklyRent =
                    rent?.weekly_rent_price || rent?.monthly_rent_price || 0;
                  const statusKey = String(
                    property?.status || "SUBMITTED",
                  ).toUpperCase();
                  const statusMeta =
                    STATUS_META[statusKey] || STATUS_META.SUBMITTED;
                  const ownerName =
                    [owner?.first_name, owner?.middle_name, owner?.last_name]
                      .filter(Boolean)
                      .join(" ") ||
                    [
                      property?.created_by?.first_name,
                      property?.created_by?.last_name,
                    ]
                      .filter(Boolean)
                      .join(" ") ||
                    owner?.name ||
                    "Landlord";

                  return (
                    <tr key={property._id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={thumb}
                            alt={
                              basic?.listing_headline ||
                              basic?.property_name ||
                              "Property"
                            }
                            className="w-14 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate max-w-[240px]">
                              {basic?.listing_headline ||
                                basic?.property_name ||
                                "Untitled Property"}
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-1 truncate max-w-[260px]">
                              <MapPin className="w-3 h-3 shrink-0" />
                              {basic?.full_address ||
                                basic?.subrup ||
                                "Address not provided"}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800">
                          {ownerName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {owner?.email || "—"}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-slate-800 whitespace-nowrap">
                        ${Number(weeklyRent || 0).toLocaleString()}
                        <span className="text-xs font-normal text-slate-500">
                          {" "}
                          /week
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                        {statusKey === "REJECTED" &&
                          property?.rejection_reason && (
                            <div
                              className="text-xs text-rose-600 mt-1 max-w-[220px] truncate"
                              title={property.rejection_reason}
                            >
                              Reason: {property.rejection_reason}
                            </div>
                          )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2.5 text-xs"
                            onClick={() => {
                              setDrawerParameters({
                                id: property._id,
                                property,
                              });
                              openSheet("propertyDetails");
                            }}
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" />
                            View
                          </Button>

                          {statusKey !== "REJECTED" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isVerifying}
                              className="h-8 px-2.5 text-xs border-rose-300 text-rose-700 hover:bg-rose-50"
                              onClick={() => {
                                setRejectTarget(property);
                                setRejectionReason("");
                              }}
                            >
                              <XCircle className="w-3.5 h-3.5 mr-1" />
                              Reject
                            </Button>
                          )}

                          {statusKey !== "APPROVED" && (
                            <Button
                              size="sm"
                              disabled={isVerifying}
                              className="h-8 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                              onClick={() =>
                                verifyProperty({
                                  propertyId: property._id,
                                  status: "APPROVED",
                                })
                              }
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                              Accept
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between w-full">
          <div className="w-28 flex justify-start">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border-slate-200 hover:border-slate-300 font-semibold text-xs text-slate-700 px-4 py-1.5 h-9 transition-all flex items-center gap-1.5 shadow-2xs bg-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </Button>
          </div>

          <span className="text-xs sm:text-sm font-medium text-slate-600 bg-slate-100/90 border border-slate-200/60 px-4 py-1.5 rounded-full shadow-2xs">
            Page{" "}
            <span className="text-slate-900 font-bold">{pagination.page}</span>{" "}
            of{" "}
            <span className="text-slate-900 font-bold">
              {pagination.totalPages}
            </span>
          </span>

          <div className="w-28 flex justify-end">
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="rounded-full border-slate-200 hover:border-slate-300 font-semibold text-xs text-slate-700 px-4 py-1.5 h-9 transition-all flex items-center gap-1.5 shadow-2xs bg-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      <Dialog.Root
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null);
            setRejectionReason("");
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 z-50" />
          <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-white rounded-xl shadow-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-semibold text-slate-900">
                Reject Property
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </Dialog.Close>
            </div>
            <p className="text-sm text-slate-600">
              Please provide a reason for rejecting{" "}
              <span className="font-semibold text-slate-800">
                {rejectTarget?.property_details?.basic?.property_name ||
                  "this property"}
              </span>
              . The landlord will be notified to update and resubmit it for
              review.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Rejection Reason <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain what needs to be fixed or updated..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRejectTarget(null);
                  setRejectionReason("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isVerifying}
                className="bg-rose-600 hover:bg-rose-700 text-white"
                onClick={handleConfirmReject}
              >
                {isVerifying ? "Rejecting..." : "Confirm Reject"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
