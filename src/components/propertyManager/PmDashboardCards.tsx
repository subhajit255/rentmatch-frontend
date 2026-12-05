import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Plus, Trash2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  completePmOnboardingSetupApi,
  getPmOnboardingStatusApi,
} from "../../actions/userManagement";
import { Button } from "../ui/button";
import { toast } from "../../custom-hooks/use-toast";

const STATE_ABBR: Record<string, string> = {
  "New South Wales": "NSW",
  Victoria: "VIC",
  Queensland: "QLD",
  "Western Australia": "WA",
  "South Australia": "SA",
  Tasmania: "TAS",
  "Australian Capital Territory": "ACT",
  "Northern Territory": "NT",
};

export default function PmDashboardCards() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, updateUser } = useAuth();

  const { data: statusData } = useQuery({
    queryKey: ["pm-onboarding-status"],
    queryFn: getPmOnboardingStatusApi,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const member = statusData?.result || user || {};
  const pv = member?.professional_verification || {};
  const pvStatus = String(pv?.status || "NOT_SUBMITTED").toUpperCase();
  const isSubscribed = Boolean(member?.is_subscribe ?? user?.is_subscribe);
  const onboardingCompleted = Boolean(
    member?.onboarding_completed ?? user?.onboarding_completed
  );

  const stateName = pv?.state_or_territory || member?.state || "New South Wales";
  const stateAbbr = STATE_ABBR[stateName] || stateName;
  const agencyName =
    pv?.agency_trading_name_and_abn ||
    member?.company_details?.company_name ||
    "Your Agency";
  const feedUrl: string = pv?.listing_feed_url || "";
  const teamInvites: string[] = Array.isArray(pv?.team_invites)
    ? pv.team_invites
    : [];
  const seatsInUse = Math.min(5, 1 + teamInvites.length);

  const [feedModalOpen, setFeedModalOpen] = useState(false);
  const [feedInput, setFeedInput] = useState(feedUrl);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [newInviteEmail, setNewInviteEmail] = useState("");
  const [localInvites, setLocalInvites] = useState<string[]>(teamInvites);

  const { mutate: savePmSettings, isPending: isSaving } = useMutation({
    mutationFn: completePmOnboardingSetupApi,
    onSuccess: (res) => {
      if (res?.result) {
        updateUser({
          professional_verification: res.result.professional_verification,
          onboarding_completed: Boolean(res.result.onboarding_completed),
        });
      }
      queryClient.invalidateQueries({ queryKey: ["pm-onboarding-status"] });
      setFeedModalOpen(false);
      setTeamModalOpen(false);
      toast({
        title: "Saved",
        description: "Agency workspace settings updated.",
        variant: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Update Failed",
        description:
          err?.response?.data?.message || "Could not update workspace settings.",
        variant: "error",
      });
    },
  });

  const openFeedModal = () => {
    if (!onboardingCompleted) {
      navigate("/account-verification");
      return;
    }
    setFeedInput(feedUrl);
    setFeedModalOpen(true);
  };

  const openTeamModal = () => {
    if (!onboardingCompleted) {
      navigate("/account-verification");
      return;
    }
    setLocalInvites(teamInvites);
    setNewInviteEmail("");
    setTeamModalOpen(true);
  };

  const handleAddInvite = () => {
    const email = newInviteEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid staff email address.",
        variant: "error",
      });
      return;
    }
    if (localInvites.includes(email)) return;
    if (1 + localInvites.length >= 5) {
      toast({
        title: "Seat Limit Reached",
        description: "Your plan includes up to 5 seats.",
        variant: "error",
      });
      return;
    }
    setLocalInvites((prev) => [...prev, email]);
    setNewInviteEmail("");
  };

  const statusBadge =
    pvStatus === "APPROVED"
      ? { label: "Approved", className: "bg-emerald-50 text-emerald-700" }
      : pvStatus === "SUBMITTED"
      ? { label: "Pending", className: "bg-amber-50 text-amber-800" }
      : pvStatus === "REJECTED"
      ? { label: "Rejected", className: "bg-rose-50 text-rose-700" }
      : { label: "Not submitted", className: "bg-slate-100 text-slate-600" };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Agency account */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col gap-3">
          <h3 className="text-base font-bold text-slate-900">Agency account</h3>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadge.className}`}
            >
              {statusBadge.label}
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#2B52BA]">
              {stateAbbr} licence {pvStatus === "APPROVED" ? "checked" : "check"}
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {agencyName}.{" "}
            {isSubscribed
              ? "Agency Connect plan is active."
              : "Agency Connect plan pending activation."}
          </p>
        </div>

        {/* Card 2: Listing feed */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col gap-3">
          <h3 className="text-base font-bold text-slate-900">Listing feed</h3>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                feedUrl
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {feedUrl ? "Healthy" : "Not linked"}
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800">
              {feedUrl ? "Feed active" : "0 feeds linked"}
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed truncate" title={feedUrl}>
            {feedUrl
              ? `Connected feed: ${feedUrl}`
              : "Connect your Agentbox or XML listing feed to sync agency listings."}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1 mt-auto">
            <Button
              type="button"
              size="sm"
              onClick={openFeedModal}
              className="rounded-full bg-[#2B52BA] hover:bg-[#234399] text-white text-xs font-semibold px-4 h-8 cursor-pointer"
            >
              Link Agentbox
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={openFeedModal}
              className="rounded-full border-[#2B52BA]/40 text-[#2B52BA] hover:bg-blue-50 text-xs font-semibold px-4 h-8 cursor-pointer"
            >
              Feed details
            </Button>
          </div>
        </div>

        {/* Card 3: Team */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col gap-3">
          <h3 className="text-base font-bold text-slate-900">Team</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {seatsInUse} of 5 seats in use. Staff see only the properties they are
            assigned.
          </p>
          <div className="pt-1 mt-auto">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={openTeamModal}
              className="rounded-full border-[#2B52BA]/40 text-[#2B52BA] hover:bg-blue-50 text-xs font-semibold px-4 h-8 cursor-pointer"
            >
              Manage team
            </Button>
          </div>
        </div>
      </div>

      {/* Listing Feed Modal */}
      <Dialog.Root open={feedModalOpen} onOpenChange={setFeedModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 z-50" />
          <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-bold text-slate-900">
                Agentbox / Listing Feed
              </Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </Dialog.Close>
            </div>
            <p className="text-xs text-slate-500">
              Enter your Agentbox or CRM XML feed URL to sync your agency property listings.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Feed URL
              </label>
              <input
                type="url"
                value={feedInput}
                onChange={(e) => setFeedInput(e.target.value)}
                placeholder="https://your-crm.example.com/agentbox-feed.xml"
                className="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setFeedModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isSaving}
                className="bg-[#2B52BA] hover:bg-[#234399] text-white"
                onClick={() =>
                  savePmSettings({
                    team_invites: teamInvites,
                    listing_feed_url: feedInput.trim(),
                  })
                }
              >
                {isSaving ? "Saving..." : "Save Feed"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Manage Team Modal */}
      <Dialog.Root open={teamModalOpen} onOpenChange={setTeamModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 z-50" />
          <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-bold text-slate-900">
                Manage Team ({1 + localInvites.length}/5 seats)
              </Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </Dialog.Close>
            </div>
            <div className="flex gap-2">
              <input
                type="email"
                value={newInviteEmail}
                onChange={(e) => setNewInviteEmail(e.target.value)}
                placeholder="staff@agency.com"
                className="flex-1 h-10 rounded-xl border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
              />
              <Button type="button" size="sm" onClick={handleAddInvite} className="h-10 px-3">
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                <span className="font-medium text-slate-800">{member?.email}</span>
                <span className="text-slate-500">Primary</span>
              </div>
              {localInvites.map((email) => (
                <div
                  key={email}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <span className="text-slate-700">{email}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setLocalInvites((prev) => prev.filter((item) => item !== email))
                    }
                    className="text-rose-500 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setTeamModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isSaving}
                className="bg-[#2B52BA] hover:bg-[#234399] text-white"
                onClick={() =>
                  savePmSettings({
                    team_invites: localInvites,
                    listing_feed_url: feedUrl,
                  })
                }
              >
                {isSaving ? "Saving..." : "Save Team"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
