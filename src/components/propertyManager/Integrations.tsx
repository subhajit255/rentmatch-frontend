import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  getPmAgentboxFeedsApi,
  linkPmAgentboxFeedApi,
} from "../../actions/userManagement";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../ui/button";
import { toast } from "../../custom-hooks/use-toast";

const HOW_LINKING_WORKS = [
  {
    step: 1,
    title: "Enter your Agent ID",
    description: "One per office.",
  },
  {
    step: 2,
    title: "Ask Agentbox support",
    description:
      "Ask them to switch on the RentMatch portal option for that Agent ID.",
  },
  {
    step: 3,
    title: "We wait for the first feed",
    description: "Status changes to Connected when a valid file arrives.",
  },
  {
    step: 4,
    title: "Listings appear",
    description:
      "Imported listings show an Agentbox tag and are image-scanned before going live.",
  },
];

const getFeedStatusBadge = (status?: string) => {
  const s = String(status || "Waiting for first feed");
  if (s === "Connected") {
    return "bg-emerald-50 text-emerald-700";
  }
  if (s === "Needs attention") {
    return "bg-rose-50 text-rose-700";
  }
  return "bg-amber-50 text-amber-800";
};

export default function Integrations() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [officeName, setOfficeName] = useState("");
  const [agentId, setAgentId] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["pm-agentbox-feeds"],
    queryFn: getPmAgentboxFeedsApi,
    staleTime: 20 * 1000,
    refetchOnWindowFocus: false,
  });

  const verificationStatus = String(
    data?.result?.verification_status ||
      user?.professional_verification?.status ||
      "NOT_SUBMITTED"
  ).toUpperCase();
  const isApproved = verificationStatus === "APPROVED";
  const feeds: any[] = data?.result?.feeds || [];
  const attentionFeeds = feeds.filter(
    (f) => Number(f?.needs_attention || 0) > 0 || f?.status === "Needs attention"
  );
  const totalNeedsAttention = attentionFeeds.reduce(
    (sum, f) => sum + Number(f?.needs_attention || 0),
    0
  );

  const { mutate: linkAgentbox, isPending: isLinking } = useMutation({
    mutationFn: linkPmAgentboxFeedApi,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["pm-agentbox-feeds"] });
      setOfficeName("");
      setAgentId("");
      toast({
        title: "Agentbox Linked",
        description: res?.message || "Waiting for first feed.",
        variant: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Could Not Link Agentbox",
        description:
          err?.response?.data?.message || "Please check your Office name and Agent ID.",
        variant: "error",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isApproved) {
      toast({
        title: "Approval Required",
        description: "Available once your Agency Account is approved.",
        variant: "error",
      });
      return;
    }
    linkAgentbox({
      office_name: officeName.trim(),
      agent_id: agentId.trim().toUpperCase(),
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1E3A8A]">
          Integrations
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Link your listing software so your properties stay up to date on RentMatch.
        </p>
      </div>

      {/* Top Row: Agentbox Card + How linking works */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-5"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#0F172A] text-white font-bold text-lg flex items-center justify-center shrink-0">
              A
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Agentbox</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Send your rental listings from Agentbox to RentMatch automatically.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Office name
              </label>
              <input
                type="text"
                required
                value={officeName}
                onChange={(e) => setOfficeName(e.target.value)}
                placeholder="e.g. Harbour Property, Newtown"
                className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Agentbox Agent ID (6 letters)
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={agentId}
                onChange={(e) => setAgentId(e.target.value.toUpperCase())}
                placeholder="e.g. HRBPRP"
                className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm uppercase text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Button
              type="submit"
              disabled={isLinking || !isApproved}
              className="rounded-full bg-[#2B52BA] hover:bg-[#234399] text-white font-semibold px-6 h-10 cursor-pointer disabled:opacity-50"
            >
              {isLinking ? "Linking..." : "Link Agentbox"}
            </Button>
            <span className="text-xs text-slate-500">
              {isApproved
                ? "Your Agency Account is approved and ready to link."
                : "Available once your Agency Account is approved."}
            </span>
          </div>
        </form>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">How linking works</h2>
          <div className="space-y-3.5">
            {HOW_LINKING_WORKS.map((item) => (
              <div key={item.step} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-[#EEF2FA] text-[#2B52BA] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {item.step}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {item.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Card: Feed health */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Feed health</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Listings from Agentbox are imported about every ten minutes.
          </p>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Loading feeds...
          </div>
        ) : feeds.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-8 text-center text-sm text-slate-500">
            No Agentbox offices linked yet. Enter your Office name and 6-letter Agent ID
            above to start syncing.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">Office</th>
                  <th className="py-3 px-4">Agent ID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Last file</th>
                  <th className="py-3 px-4">Live listings</th>
                  <th className="py-3 pl-4">Needs attention</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {feeds.map((feed: any, idx: number) => (
                  <tr key={feed.agent_id || idx} className="hover:bg-slate-50/60">
                    <td className="py-3.5 pr-4 font-semibold text-slate-900">
                      {feed.office_name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {feed.agent_id}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${getFeedStatusBadge(
                          feed.status
                        )}`}
                      >
                        {feed.status || "Waiting for first feed"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {feed.last_file || "Not yet"}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800">
                      {feed.live_listings ?? 0}
                    </td>
                    <td className="py-3.5 pl-4 text-slate-800">
                      {feed.needs_attention ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalNeedsAttention > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 space-y-2.5">
            <p className="text-xs text-amber-900 font-medium">
              {totalNeedsAttention} listing{totalNeedsAttention > 1 ? "s are" : " is"}{" "}
              missing required details and held back. Fix them in Agentbox and they will
              import on the next feed.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => navigate("/my-properties")}
              className="rounded-full border-[#2B52BA]/40 text-[#2B52BA] bg-white hover:bg-blue-50 text-xs font-semibold px-4 h-8 cursor-pointer"
            >
              View listings
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
