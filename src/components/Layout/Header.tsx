import React from "react";
import { Search, Bell, Menu, X } from "lucide-react";
import { User } from "../types";
import { Select, SelectContent, SelectItem, SelectTrigger } from "../ui/select";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { IMAGES } from "../../assets/index";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { getAllProperty } from '../../actions/property';
import {
  markAllNotificationsAsRead,
  notificationList,
  registerFcmTokenApi,
  updateNotificationStatus,
} from "../../actions/common";
import { getFcmToken, listenForegroundNotifications } from "../../utils/fcm";
import { toast } from "../../custom-hooks/use-toast";

interface HeaderProps {
  user: User;
  onMenuToggle: () => void;
  customUser: any;
}

export interface PropertySearch {
  search?: string;
}

const defaultFilter: PropertySearch = {
  search: "",
};

export const Header: React.FC<HeaderProps> = ({
  user,
  onMenuToggle,
  customUser,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [selectedValue, setSelectedValue] = React.useState<string>("");
  const [searchTerm, setSearchTerm] = React.useState("");
  const [propertySearch, setPropertySearch] =
    React.useState<PropertySearch>(defaultFilter);
  const [showNotifPrompt, setShowNotifPrompt] = React.useState<boolean>(() => {
    if (typeof window === "undefined" || typeof Notification === "undefined")
      return false;
    if (Notification.permission === "granted") return false;
    return sessionStorage.getItem("rm_notif_prompt_dismissed") !== "1";
  });
  const [isEnablingPush, setIsEnablingPush] = React.useState(false);
  const [isNotifOpen, setIsNotifOpen] = React.useState(false);

  const [searchParams, setSearchParams] = useSearchParams();

  React.useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchTerm.trim()) {
        setSearchParams({ search: searchTerm });
      } else {
        searchParams.delete("search");
        setSearchParams(searchParams);
      }
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  // const { data: property, isLoading, isFetching } = useQuery({
  //   queryKey: ["allProperty", propertySearch],
  //   queryFn: () => getAllProperty({ ...propertySearch }),
  //   staleTime: 5 * 60 * 1000,
  //   refetchOnWindowFocus: false,
  //   // 1. Only run if path is correct AND search term is not empty
  //   enabled:
  //     location.pathname === '/explore-properties' &&
  //     !!propertySearch.search?.trim(),
  // });

  const queryClient = useQueryClient();

  React.useEffect(() => {
    const activeRole = customUser?.role || user?.role;
    if (activeRole && activeRole !== "GUEST") {
      if (
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      ) {
        setShowNotifPrompt(false);
        getFcmToken(0).then((token) => {
          if (token) {
            registerFcmTokenApi(token).catch((err) =>
              console.warn("[FCM] Failed to sync token post-login:", err),
            );
          }
        });
      }
    }

    const unsubscribe = listenForegroundNotifications((payload) => {
      const title =
        payload?.notification?.title ||
        payload?.data?.title ||
        "New Notification";
      const description =
        payload?.notification?.body || payload?.data?.body || "";
      toast({
        title,
        description,
      });
      queryClient.invalidateQueries({ queryKey: ["notification-list"] });
    });
    return unsubscribe;
  }, [queryClient, customUser?.role, user?.role]);

  const handleEnablePushClick = async () => {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      toast({
        title: "HTTPS Required",
        description: "Push notifications require HTTPS (or localhost).",
        variant: "error",
      });
      return;
    }
    setIsEnablingPush(true);
    try {
      const token = await getFcmToken(0);
      if (token) {
        await registerFcmTokenApi(token);
        setShowNotifPrompt(false);
        toast({
          title: "Push notifications enabled",
          variant: "success",
        });
      } else if (
        typeof Notification !== "undefined" &&
        Notification.permission === "denied"
      ) {
        toast({
          title: "Notifications Blocked in Browser",
          description:
            "Click the lock/tune icon in your browser's address bar → Notifications → Allow, then reload.",
          variant: "error",
        });
      }
    } finally {
      setIsEnablingPush(false);
    }
  };

  const { data: notificationData, isLoading: isNotificationLoading } = useQuery(
    {
      queryKey: ["notification-list"],
      queryFn: () => notificationList({ page: 1, limit: 20 }),
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
    },
  );
  const notifications: any[] = notificationData?.result?.data ?? [];
  const unreadCount: number =
    notificationData?.unread_count ??
    notifications.filter((n: any) => n?.status === "UNREAD").length;

  const { mutate: markSingleRead } = useMutation({
    mutationFn: (id: string) => updateNotificationStatus(id, "READ"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-list"] });
    },
  });

  const { mutate: markAllRead, isPending: isMarkingAll } = useMutation({
    mutationFn: () => markAllNotificationsAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-list"] });
    },
  });

  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  const handleNavigate = () => {
    navigate("/profile");
    setSelectedValue("");
  };

  const handleClear = () => {
    setSearchTerm("");
    setPropertySearch({ search: "" });
  };

  // const notificationData = [
  //   {
  //     "_id": "69b2dc0de0b9bbcc1bb75e3e",
  //     "title": "New Property",
  //     "message": "New Property{Property Ronak}",
  //     "created_at": "2026-03-12",
  //     "status": "UNREAD",
  //     "member_id": null,
  //     "group_owner_id": null,
  //     "user_id": "6908f8a4e648fa1e6f072348",
  //     "__v": 0
  //   },
  //   {
  //     "_id": "69a93417e0b9bbcc1bb732d8",
  //     "title": "New Property",
  //     "message": "New Property{Property WS House}",
  //     "created_at": "2026-03-05",
  //     "status": "UNREAD",
  //     "member_id": null,
  //     "group_owner_id": null,
  //     "user_id": "6908f8a4e648fa1e6f072348",
  //     "__v": 0
  //   },
  //   {
  //     "_id": "69a93179e0b9bbcc1bb73195",
  //     "title": "New Property",
  //     "message": "New Property{Property 5.3.26}",
  //     "created_at": "2026-03-05",
  //     "status": "UNREAD",
  //     "member_id": null,
  //     "group_owner_id": null,
  //     "user_id": "6908f8a4e648fa1e6f072348",
  //     "__v": 0
  //   },
  //   {
  //     "_id": "69a16542c582ec80349c2cb1",
  //     "title": "New Property",
  //     "message": "New Property{Property Manager Ronak}",
  //     "created_at": "2026-02-27",
  //     "status": "UNREAD",
  //     "member_id": null,
  //     "group_owner_id": null,
  //     "user_id": "6908f8a4e648fa1e6f072348",
  //     "__v": 0
  //   },
  //   {
  //     "_id": "699f03f6c582ec80349bd6be",
  //     "title": "New Property",
  //     "message": "New Property{Very new Property}",
  //     "created_at": "2026-02-25",
  //     "status": "UNREAD",
  //     "member_id": null,
  //     "group_owner_id": null,
  //     "user_id": "6908f8a4e648fa1e6f072348",
  //     "__v": 0
  //   },
  //   {
  //     "_id": "699db71f28482bfd64f2b9c6",
  //     "title": "New Property",
  //     "message": "New Property{New town flat}",
  //     "created_at": "2026-02-24",
  //     "status": "UNREAD",
  //     "member_id": null,
  //     "group_owner_id": null,
  //     "user_id": "6908f8a4e648fa1e6f072348",
  //     "__v": 0
  //   },
  //   {
  //     "_id": "699da73628482bfd64f2b7bf",
  //     "title": "New Property",
  //     "message": "New Property{propt 8765432}",
  //     "created_at": "2026-02-24",
  //     "status": "UNREAD",
  //     "member_id": null,
  //     "group_owner_id": null,
  //     "user_id": "6908f8a4e648fa1e6f072348",
  //     "__v": 0
  //   },
  //   {
  //     "_id": "699d990128482bfd64f2b649",
  //     "title": "New Property",
  //     "message": "New Property{ot oea}",
  //     "created_at": "2026-02-24",
  //     "status": "UNREAD",
  //     "member_id": null,
  //     "group_owner_id": null,
  //     "user_id": "6908f8a4e648fa1e6f072348",
  //     "__v": 0
  //   }
  // ]

  const activeRole = customUser?.role || user?.role;

  return (
    <>
      {showNotifPrompt && activeRole && activeRole !== "GUEST" && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm bg-white border border-blue-200 shadow-lg rounded-2xl p-4 flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="text-sm font-semibold text-slate-900">
                Enable Push Notifications
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem("rm_notif_prompt_dismissed", "1");
                setShowNotifPrompt(false);
              }}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {typeof Notification !== "undefined" &&
            Notification.permission === "denied"
              ? "Notifications are blocked in your browser. Click the lock/tune icon in the address bar → Notifications → Allow, then reload."
              : "Stay updated on property approvals, inspection requests, invitations, and new messages."}
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem("rm_notif_prompt_dismissed", "1");
                setShowNotifPrompt(false);
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-full"
            >
              Not now
            </button>
            <button
              type="button"
              disabled={isEnablingPush}
              onClick={handleEnablePushClick}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-full disabled:opacity-50"
            >
              {isEnablingPush ? "Enabling..." : "Enable"}
            </button>
          </div>
        </div>
      )}
      <div className="w-full flex bg-white items-center justify-end">
        {/* Mobile menu button */}
        <button
          onClick={onMenuToggle}
          className="lg:hidden mr-auto p-1.5 rounded-md hover:bg-gray-100"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Search bar */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-4">
          {location.pathname === "/explore-properties" && (
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search properties..."
                className="w-full pl-10 pr-4 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                {/* {(isLoading || isFetching) && searchTerm && (
                <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              )} */}

                {searchTerm && (
                  <button
                    onClick={handleClear}
                    className="p-0.5 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User section */}
        <div className="flex items-center space-x-3">
          {/* Notifications */}
          {!isNotificationLoading ? (
            <div className="flex bg-white items-center justify-end">
              <div className="relative p-1 text-gray-400 hover:text-gray-600 transition-colors">
                <Select
                  open={isNotifOpen}
                  onOpenChange={setIsNotifOpen}
                  onValueChange={(value) => {
                    const target = notifications.find(
                      (n: any) => n._id === value,
                    );
                    if (target && target.status === "UNREAD") {
                      markSingleRead(value);
                    }
                  }}
                >
                  <SelectTrigger
                    className="border-0 bg-transparent focus:ring-0 p-0 h-auto shadow-none"
                    arrow={false}
                  >
                    <div className="relative p-1">
                      <Bell className="w-5 h-5" />
                      {/* Show red dot only if there are unread notifications */}
                      {unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </div>
                  </SelectTrigger>

                  <SelectContent align="end" sideOffset={8} className="w-80">
                    <div className="px-3 py-2 font-semibold text-sm border-b mb-1 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span>Notifications</span>
                        {unreadCount > 0 && (
                          <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                            {unreadCount} unread
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          disabled={isMarkingAll}
                          onClick={(e) => {
                            e.stopPropagation();
                            markAllRead();
                          }}
                          className="text-xs font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    {typeof Notification !== "undefined" &&
                      Notification.permission === "default" && (
                        <div className="px-3 py-2 bg-amber-50 border-b flex items-center justify-between gap-2">
                          <span className="text-xs text-amber-800">
                            Enable push alerts?
                          </span>
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              const token = await getFcmToken(0);
                              if (token) {
                                await registerFcmTokenApi(token);
                                toast({
                                  title: "Push notifications enabled",
                                  variant: "success",
                                });
                              }
                            }}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                          >
                            Allow
                          </button>
                        </div>
                      )}
                    {typeof Notification !== "undefined" &&
                      Notification.permission === "denied" && (
                        <div className="px-3 py-2 bg-red-50 border-b text-[11px] text-red-700 leading-snug">
                          Browser notifications are blocked. Allow them in your
                          browser&apos;s site settings (lock/tune icon in the
                          address bar) and reload.
                        </div>
                      )}

                    {notifications.length > 0 ? (
                      <>
                        {notifications.slice(0, 20).map((notif: any) => {
                          const isUnread = notif?.status === "UNREAD";
                          return (
                            <SelectItem
                              key={notif._id}
                              value={notif._id}
                              className={`cursor-pointer py-2.5 ${
                                isUnread ? "bg-blue-50/60" : ""
                              }`}
                            >
                              <div className="flex items-start gap-2 w-full">
                                <span
                                  className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                                    isUnread ? "bg-blue-600" : "bg-transparent"
                                  }`}
                                />
                                <div className="flex flex-col gap-0.5 items-start min-w-0">
                                  <span
                                    className={`line-clamp-1 ${
                                      isUnread
                                        ? "font-semibold text-gray-900"
                                        : "font-medium text-gray-700"
                                    }`}
                                  >
                                    {notif.title}
                                  </span>
                                  <span className="text-xs text-gray-500 line-clamp-2 text-left">
                                    {notif.message}
                                  </span>
                                  <span className="text-[10px] text-gray-400">
                                    {notif.createdAt
                                      ? new Date(
                                          notif.createdAt,
                                        ).toLocaleString()
                                      : notif.created_at}
                                  </span>
                                </div>
                              </div>
                            </SelectItem>
                          );
                        })}
                        <button
                          type="button"
                          className="w-full p-3 text-center border-t cursor-pointer hover:bg-gray-50"
                          onPointerDown={(e) => {
                            e.preventDefault();
                            setIsNotifOpen(false);
                            navigate("/notification");
                          }}
                          onClick={() => {
                            setIsNotifOpen(false);
                            navigate("/notification");
                          }}
                        >
                          <span className="text-sm font-semibold text-blue-600">
                            View all notifications
                          </span>
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="p-4 text-center text-sm text-gray-500">
                          No new notifications
                        </div>
                        <button
                          type="button"
                          className="w-full p-3 text-center border-t cursor-pointer hover:bg-gray-50"
                          onPointerDown={(e) => {
                            e.preventDefault();
                            setIsNotifOpen(false);
                            navigate("/notification");
                          }}
                          onClick={() => {
                            setIsNotifOpen(false);
                            navigate("/notification");
                          }}
                        >
                          <span className="text-sm font-semibold text-blue-600">
                            View all notifications
                          </span>
                        </button>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : null}

          {/* <button className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors">
          <Bell className="w-5 h-5" />
          <div className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></div>
        </button> */}

          {/* User profile */}
          <div className="flex items-center space-x-3">
            {customUser?.role !== "GUEST" && (
              <div className="text-right hidden sm:block leading-tight">
                <p className="text-xs font-semibold text-gray-900 leading-tight">{`${customUser?.first_name} ${customUser?.last_name}`}</p>
                <p className="text-[11px] text-gray-500 leading-tight">
                  {customUser?.email}
                </p>
              </div>
            )}
            <div className="relative">
              <Select
                value={selectedValue}
                onValueChange={(value) => {
                  if (value === "logout") handleLogout();
                  else if (value === "profile") handleNavigate();
                }}
              >
                <SelectTrigger
                  className="border-0 bg-transparent focus:ring-0 p-0 h-auto shadow-none"
                  arrow={true}
                >
                  <div className="relative">
                    <img
                      src={customUser?.avatar || IMAGES.user_img}
                      alt={customUser?.first_name + " " + customUser?.last_name}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-border"
                    />
                    {user?.status === "online" && (
                      <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></div>
                    )}
                  </div>
                  {customUser?.role && (
                    <span className="px-2 text-xs font-medium text-slate-700">
                      {customUser?.role}
                    </span>
                  )}
                </SelectTrigger>

                <SelectContent align="end" sideOffset={8} className="w-40">
                  {customUser?.role !== "GUEST" && (
                    <SelectItem value="profile">Profile</SelectItem>
                  )}
                  <SelectItem value="logout">Logout</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
