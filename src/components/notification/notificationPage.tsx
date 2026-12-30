import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Mail,
  MailOpen,
} from "lucide-react";
import {
  markAllNotificationsAsRead,
  notificationList,
  updateNotificationStatus,
} from "../../actions/common";
import { Button } from "../ui/button";
import { toast } from "../../custom-hooks/use-toast";

type FilterTab = "ALL" | "UNREAD" | "READ";

export default function NotificationPage() {
  const [statusFilter, setStatusFilter] = useState<FilterTab>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["notification-list", currentPage, limit, statusFilter],
    queryFn: () =>
      notificationList({ page: currentPage, limit, status: statusFilter }),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const notifications: any[] = data?.result?.data ?? [];
  const unreadCount: number = data?.unread_count ?? 0;
  const totalPages: number = data?.result?.pagination?.totalPages ?? 1;

  const invalidateNotifications = () => {
    queryClient.invalidateQueries({ queryKey: ["notification-list"] });
  };

  const { mutate: toggleStatus, isPending: isToggling } = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "READ" | "UNREAD" }) =>
      updateNotificationStatus(id, status),
    onSuccess: (_res, variables) => {
      invalidateNotifications();
      toast({
        title:
          variables.status === "READ"
            ? "Marked as read"
            : "Marked as unread",
        variant: "success",
      });
    },
    onError: () => {
      toast({
        title: "Failed to update notification status",
        variant: "error",
      });
    },
  });

  const { mutate: markAllRead, isPending: isMarkingAll } = useMutation({
    mutationFn: () => markAllNotificationsAsRead(),
    onSuccess: () => {
      invalidateNotifications();
      toast({
        title: "All notifications marked as read",
        variant: "success",
      });
    },
    onError: () => {
      toast({
        title: "Failed to mark notifications as read",
        variant: "error",
      });
    },
  });

  const handleTabChange = (tab: FilterTab) => {
    setStatusFilter(tab);
    setCurrentPage(1);
  };

  return (
    <div className="common-container pb-10">
      <div className="w-full mx-auto flex flex-col gap-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Notifications
            </h1>
            <span className="inline-flex items-center rounded-full bg-blue-50 text-blue-700 border border-blue-200/60 px-2.5 py-0.5 text-xs font-semibold">
              {unreadCount} Unread
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            disabled={unreadCount === 0 || isMarkingAll}
            onClick={() => markAllRead()}
            className="rounded-full border-slate-200 hover:border-blue-600 hover:text-blue-600 font-semibold text-xs px-4 h-9 self-start sm:self-auto flex items-center gap-1.5"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all as read
          </Button>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          {(["ALL", "UNREAD", "READ"] as FilterTab[]).map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => handleTabChange(tab)}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? "bg-primary text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {tab === "ALL" ? "All" : tab === "UNREAD" ? "Unread" : "Read"}
              </button>
            );
          })}
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs animate-pulse flex items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                </div>
                <div className="h-8 bg-slate-100 rounded-full w-28" />
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-100 shadow-xs text-center px-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3 text-slate-400">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              No {statusFilter === "ALL" ? "" : statusFilter.toLowerCase() + " "}notifications
            </h3>
            <p className="text-sm text-slate-500">
              You're all caught up! New updates will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notif: any) => {
              const isUnread = notif?.status === "UNREAD";
              const nextStatus: "READ" | "UNREAD" = isUnread ? "READ" : "UNREAD";
              const timestamp = notif?.createdAt
                ? new Date(notif.createdAt).toLocaleString()
                : notif?.created_at || "";

              return (
                <div
                  key={notif._id}
                  className={`rounded-2xl border p-4 sm:p-5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isUnread
                      ? "bg-blue-50/40 border-blue-200/80 shadow-xs"
                      : "bg-white border-slate-100"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <span
                      className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                        isUnread ? "bg-blue-600" : "bg-slate-300"
                      }`}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={`text-sm sm:text-base ${
                            isUnread
                              ? "font-bold text-slate-900"
                              : "font-semibold text-slate-700"
                          }`}
                        >
                          {notif.title || "Notification"}
                        </h3>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            isUnread
                              ? "bg-blue-100 text-blue-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {isUnread ? "Unread" : "Read"}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {notif.message}
                      </p>
                      {timestamp && (
                        <p className="text-xs text-slate-400">{timestamp}</p>
                      )}
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isToggling}
                    onClick={() =>
                      toggleStatus({ id: notif._id, status: nextStatus })
                    }
                    className="rounded-full border-slate-200 hover:border-blue-600 hover:text-blue-600 font-semibold text-xs px-3.5 h-8 self-start sm:self-center shrink-0 flex items-center gap-1.5 bg-white"
                  >
                    {isUnread ? (
                      <>
                        <MailOpen className="w-3.5 h-3.5" />
                        Mark as read
                      </>
                    ) : (
                      <>
                        <Mail className="w-3.5 h-3.5" />
                        Mark as unread
                      </>
                    )}
                  </Button>
                </div>
              );
            })}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 px-1 py-2">
                <div className="w-28 flex justify-start">
                  {currentPage > 1 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="rounded-full border-slate-200 hover:border-blue-600 hover:text-blue-600 font-semibold text-xs px-3.5 h-9 flex items-center gap-1 bg-white"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Previous
                    </Button>
                  )}
                </div>

                <span className="text-xs sm:text-sm font-medium text-slate-600 bg-slate-100 border border-slate-200/60 px-4 py-1.5 rounded-full">
                  Page <span className="text-slate-900 font-bold">{currentPage}</span> of{" "}
                  <span className="text-slate-900 font-bold">{totalPages}</span>
                </span>

                <div className="w-28 flex justify-end">
                  {currentPage < totalPages && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="rounded-full border-slate-200 hover:border-blue-600 hover:text-blue-600 font-semibold text-xs px-3.5 h-9 flex items-center gap-1 bg-white"
                    >
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
