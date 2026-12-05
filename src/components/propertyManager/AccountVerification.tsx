import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, ShieldCheck, AlertCircle, Clock, CreditCard, Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  completePmOnboardingSetupApi,
  getPmOnboardingStatusApi,
  submitPmVerificationApi,
} from "../../actions/userManagement";
import { getSubscriptionPlanListForOwnersApi } from "../../actions/subscriptions";
import SubscriptionCard from "../cards/subscription";
import { Button } from "../ui/button";
import { toast } from "../../custom-hooks/use-toast";
import { planType } from "../../types/admin";

const AUSTRALIAN_STATES = [
  "New South Wales",
  "Victoria",
  "Queensland",
  "Western Australia",
  "South Australia",
  "Tasmania",
  "Australian Capital Territory",
  "Northern Territory",
];

const PROFESSIONAL_CATEGORIES = [
  "Property manager",
  "Real estate agent",
  "Principal / Licensee in charge",
];

const PLAN_FEATURES: Record<string, string[]> = {
  "Property Manager": [
    "Full renter profiles",
    "Unlimited matches & Invitations",
    "Inspection scheduling",
    "Shortlisting",
    "Agency team & listing feed tools",
  ],
};

const ONBOARDING_STEPS = [
  {
    step: 1,
    title: "Submit your details",
    description: "Agency, licence and consent.",
  },
  {
    step: 2,
    title: "Register check",
    description: "We check the official register for your state.",
  },
  {
    step: 3,
    title: "Administrator approval",
    description: "A person reviews and records the decision.",
  },
  {
    step: 4,
    title: "Choose a plan",
    description: "Agency Connect, billed in AUD.",
  },
  {
    step: 5,
    title: "Set up team and feed",
    description: "Invite staff and connect your listings.",
  },
];

export default function AccountVerification() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, updateUser, refreshUser } = useAuth();

  const { data: statusData, isLoading: statusLoading } = useQuery({
    queryKey: ["pm-onboarding-status"],
    queryFn: getPmOnboardingStatusApi,
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  });

  const member = statusData?.result || user || {};
  const verification = member?.professional_verification || {};
  const verificationStatus: string = verification?.status || "NOT_SUBMITTED";
  const isSubscribed = Boolean(member?.is_subscribe ?? user?.is_subscribe);
  const onboardingCompleted = Boolean(member?.onboarding_completed ?? user?.onboarding_completed);

  const [formState, setFormState] = useState({
    state_or_territory: "New South Wales",
    professional_category: "Property manager",
    licence_number: "",
    legal_name_on_register: "",
    agency_trading_name_and_abn: "",
    consent_to_register_check: false,
  });

  const [teamInvitesText, setTeamInvitesText] = useState("");
  const [listingFeedUrl, setListingFeedUrl] = useState("");

  useEffect(() => {
    if (!member) return;
    setFormState((prev) => ({
      state_or_territory:
        verification?.state_or_territory || member?.state || prev.state_or_territory,
      professional_category:
        verification?.professional_category || prev.professional_category,
      licence_number:
        verification?.licence_number ||
        member?.company_details?.company_number ||
        prev.licence_number,
      legal_name_on_register:
        verification?.legal_name_on_register ||
        [member?.first_name, member?.last_name].filter(Boolean).join(" ") ||
        prev.legal_name_on_register,
      agency_trading_name_and_abn:
        verification?.agency_trading_name_and_abn ||
        member?.company_details?.company_name ||
        prev.agency_trading_name_and_abn,
      consent_to_register_check: Boolean(verification?.consent_to_register_check),
    }));
  }, [statusData]);

  // Keep AuthContext synced with latest server onboarding/approval/subscription state
  useEffect(() => {
    if (!statusData?.result) return;
    const latest = statusData.result;
    updateUser({
      is_subscribe: Boolean(latest.is_subscribe),
      onboarding_completed: Boolean(latest.onboarding_completed),
      professional_verification: latest.professional_verification,
    });
  }, [statusData]);

  const { data: plansData, isLoading: plansLoading } = useQuery({
    queryKey: ["plans", "property_manager", "onboarding"],
    queryFn: () => getSubscriptionPlanListForOwnersApi("property_manager", {}),
    enabled: verificationStatus === "APPROVED" && !isSubscribed,
    staleTime: 5 * 60 * 1000,
  });

  const plans: planType[] = plansData?.result ?? [];

  const { mutate: submitVerification, isPending: isSubmitting } = useMutation({
    mutationFn: submitPmVerificationApi,
    onSuccess: async (res) => {
      if (res?.result) {
        updateUser({
          professional_verification: res.result.professional_verification,
        });
      }
      await queryClient.invalidateQueries({ queryKey: ["pm-onboarding-status"] });
      toast({
        title: "Submitted for Approval",
        description: res?.message || "Your agency details have been submitted for review.",
        variant: "success",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Submission Failed",
        description: err?.response?.data?.message || "Please check all required fields.",
        variant: "error",
      });
    },
  });

  const { mutate: completeSetup, isPending: isCompleting } = useMutation({
    mutationFn: completePmOnboardingSetupApi,
    onSuccess: async (res) => {
      updateUser({
        onboarding_completed: true,
        professional_verification: res?.result?.professional_verification,
      });
      try {
        await refreshUser();
      } catch {}
      await queryClient.invalidateQueries({ queryKey: ["pm-onboarding-status"] });
      toast({
        title: "Onboarding Complete",
        description: "Your Property Manager workspace is now unlocked.",
        variant: "success",
      });
      navigate("/dashboard");
    },
    onError: (err: any) => {
      toast({
        title: "Setup Failed",
        description: err?.response?.data?.message || "Could not complete onboarding.",
        variant: "error",
      });
    },
  });

  const currentStep = (() => {
    if (onboardingCompleted) return 6;
    if (verificationStatus === "APPROVED" && isSubscribed) return 5;
    if (verificationStatus === "APPROVED" && !isSubscribed) return 4;
    if (verificationStatus === "SUBMITTED") return 3;
    return 1;
  })();

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    submitVerification(formState);
  };

  const handleCompleteSetup = (e: React.FormEvent) => {
    e.preventDefault();
    const invites = teamInvitesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    completeSetup({
      team_invites: invites,
      listing_feed_url: listingFeedUrl.trim() || undefined,
    });
  };

  if (statusLoading && !member?._id) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Loading account verification status...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2B52BA] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to dashboard
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Step Content */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 sm:p-8">
          {/* STEP 1 (OR REJECTED): SUBMIT DETAILS */}
          {(verificationStatus === "NOT_SUBMITTED" || verificationStatus === "REJECTED") && (
            <form onSubmit={handleSubmitForm} className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Request a professional account
                </h1>
                <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                  Submit your agency and registration details. RentMatch checks the official
                  register before granting access to tenant matches.
                </p>
              </div>

              {verificationStatus === "REJECTED" && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Your previous request was rejected</p>
                    {verification?.rejection_reason && (
                      <p className="text-xs mt-1">Reason: {verification.rejection_reason}</p>
                    )}
                    <p className="text-xs mt-1 text-rose-700">
                      Please update your details below and resubmit for administrator approval.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    State or territory
                  </label>
                  <select
                    value={formState.state_or_territory}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, state_or_territory: e.target.value }))
                    }
                    className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
                  >
                    {AUSTRALIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Professional category
                  </label>
                  <select
                    value={formState.professional_category}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, professional_category: e.target.value }))
                    }
                    className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
                  >
                    {PROFESSIONAL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Licence or registration no.
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.licence_number}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, licence_number: e.target.value }))
                    }
                    placeholder="e.g. 12345678"
                    className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Legal name on the register
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.legal_name_on_register}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, legal_name_on_register: e.target.value }))
                    }
                    placeholder="As shown on the register"
                    className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Agency trading name and ABN
                </label>
                <input
                  type="text"
                  required
                  value={formState.agency_trading_name_and_abn}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, agency_trading_name_and_abn: e.target.value }))
                  }
                  placeholder="Agency name, ABN"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
                />
              </div>

              <label className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.consent_to_register_check}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, consent_to_register_check: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#2B52BA] focus:ring-[#2B52BA]"
                />
                <span className="text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Consent to register check.</strong> I
                  authorise RentMatch to check the relevant official register and keep a minimal
                  verification record.
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-full bg-[#2B52BA] hover:bg-[#234399] text-white font-semibold px-6 h-11 cursor-pointer"
                >
                  {isSubmitting ? "Submitting..." : "Submit for approval"}
                </Button>

                <span
                  className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-medium ${
                    verificationStatus === "REJECTED"
                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                      : "bg-amber-50 text-amber-800 border border-amber-200"
                  }`}
                >
                  Status:{" "}
                  {verificationStatus === "REJECTED" ? "rejected" : "not submitted"}
                </span>
              </div>
            </form>
          )}

          {/* STEP 2 & 3: PENDING ADMIN APPROVAL */}
          {verificationStatus === "SUBMITTED" && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Register check &amp; Administrator approval
                  </h1>
                  <p className="text-sm text-slate-500">
                    Your details have been submitted and are currently under review by an
                    administrator.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">State / Territory</span>
                  <span className="font-medium text-slate-800">
                    {verification?.state_or_territory}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Category</span>
                  <span className="font-medium text-slate-800">
                    {verification?.professional_category}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Licence No.</span>
                  <span className="font-medium text-slate-800">
                    {verification?.licence_number}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Legal Name</span>
                  <span className="font-medium text-slate-800">
                    {verification?.legal_name_on_register}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Agency &amp; ABN</span>
                  <span className="font-medium text-slate-800">
                    {verification?.agency_trading_name_and_abn}
                  </span>
                </div>
              </div>

              <div className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                Status: pending administrator approval
              </div>
            </div>
          )}

          {/* STEP 4: CHOOSE A PLAN (SUBSCRIPTION) */}
          {verificationStatus === "APPROVED" && !isSubscribed && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Step 4: Choose a subscription plan
                  </h1>
                  <p className="text-sm text-slate-500">
                    Your agency verification is approved! Select a plan below to activate your
                    account.
                  </p>
                </div>
              </div>

              {plansLoading ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Loading Agency Connect plans...
                </div>
              ) : plans.length === 0 ? (
                <div className="rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
                  No active Property Manager plans found. Please contact support.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {plans.map((plan: planType, idx: number) => (
                    <SubscriptionCard
                      key={plan?._id || plan?.id || idx}
                      features={PLAN_FEATURES}
                      plan={plan}
                      isAdmin={false}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: SET UP TEAM AND FEED */}
          {verificationStatus === "APPROVED" && isSubscribed && !onboardingCompleted && (
            <form onSubmit={handleCompleteSetup} className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-blue-50 text-[#2B52BA] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Step 5: Set up team and feed
                  </h1>
                  <p className="text-sm text-slate-500">
                    Invite staff members and optionally connect your listing feed to unlock your
                    full Property Manager workspace.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Invite staff emails (optional, comma-separated)
                </label>
                <input
                  type="text"
                  value={teamInvitesText}
                  onChange={(e) => setTeamInvitesText(e.target.value)}
                  placeholder="e.g. agent1@agency.com, agent2@agency.com"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Listing feed URL (optional)
                </label>
                <input
                  type="url"
                  value={listingFeedUrl}
                  onChange={(e) => setListingFeedUrl(e.target.value)}
                  placeholder="https://your-crm.example.com/feed.xml"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B52BA]/20"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button
                  type="submit"
                  disabled={isCompleting}
                  className="rounded-full bg-[#2B52BA] hover:bg-[#234399] text-white font-semibold px-6 h-11 cursor-pointer"
                >
                  {isCompleting
                    ? "Completing Onboarding..."
                    : "Complete onboarding & unlock workspace"}
                </Button>
              </div>
            </form>
          )}

          {/* COMPLETED */}
          {onboardingCompleted && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Professional account verified
                  </h1>
                  <p className="text-sm text-slate-500">
                    Your agency verification, subscription plan, and onboarding are complete.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  onClick={() => navigate("/my-properties")}
                  className="rounded-full bg-[#2B52BA] hover:bg-[#234399] text-white font-semibold px-6 h-10 cursor-pointer"
                >
                  Go to My Properties
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/dashboard")}
                  className="rounded-full px-5 h-10 cursor-pointer"
                >
                  Go to Dashboard
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Right: What happens next + Web portal only */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">What happens next</h2>

            <div className="space-y-4">
              {ONBOARDING_STEPS.map((item) => {
                const isDone = currentStep > item.step;
                const isCurrent = currentStep === item.step;
                return (
                  <div key={item.step} className="flex items-start gap-3">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isDone
                          ? "bg-emerald-600 text-white"
                          : isCurrent
                          ? "bg-[#2B52BA] text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4" /> : item.step}
                    </div>
                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          isCurrent ? "text-[#2B52BA]" : "text-slate-900"
                        }`}
                      >
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{item.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-[#EEF2FA] border border-[#DCE4F5] p-5 text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-900">Web portal only.</strong> Professional accounts do
            not get a mobile workspace. Tenant details, invitations and agency tools unlock only
            after approval and an active plan.
          </div>
        </div>
      </div>
    </div>
  );
}
