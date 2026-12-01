import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { getTermsAndPrivacyApi } from "../../actions/cms/faq";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../ui/button";

const DEFAULT_PRIVACY_POLICY_HTML = `
  <p>At <strong>RentMatch</strong>, we are committed to protecting your privacy and keeping your personal and contact information secure.</p>
  <h3>1. Information We Collect</h3>
  <p>We collect account details (name, email, phone number), rental preferences, property listing details, and platform activity necessary to match renters with suitable properties and landlords.</p>
  <h3>2. Privacy-First Renter Matching</h3>
  <p>Renters are represented by an anonymized member ID (e.g., <code>RM-XXXX</code>) in landlord search results. Your real name and contact details remain private until you explicitly accept a landlord's connection invitation.</p>
  <h3>3. How We Use Your Information</h3>
  <ul>
    <li>To match renters and properties based on budget, location, and preferences.</li>
    <li>To facilitate secure invitations, inspections, and direct messaging after mutual consent.</li>
    <li>To process subscriptions and maintain platform security.</li>
  </ul>
  <h3>4. Contact &amp; Data Rights</h3>
  <p>You may review, update, or request deletion of your account information at any time through your Settings or Help Center.</p>
`;

const DEFAULT_TERMS_HTML = `
  <p>Welcome to <strong>RentMatch</strong>. By accessing or using our platform, you agree to comply with these Terms &amp; Conditions.</p>
  <h3>1. Platform Use</h3>
  <p>RentMatch connects prospective renters with landlords and property managers. Users must provide accurate, truthful information in all listings, profiles, and communications.</p>
  <h3>2. Subscriptions &amp; Billing</h3>
  <p>Landlord and property manager subscriptions renew according to the selected billing cycle and can be cancelled at any time from the Pricing and Plans section.</p>
  <h3>3. Privacy &amp; Conduct</h3>
  <p>Landlords and agents must respect renter privacy and only contact renters who have accepted an invitation or initiated communication.</p>
`;

const Policy = () => {
  const { user } = useAuth();
  const location = useLocation();
  const path = location.pathname;

  const policyType = useMemo(() => {
    if (path.includes("terms-and-conditions")) {
      return "TERMS_AND_CONDITIONS";
    }
    return "PRIVACY_POLICY";
  }, [path]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["privacy-n-terms", policyType],
    queryFn: () => getTermsAndPrivacyApi(policyType),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });

  const DataResult = useMemo(() => {
    if (!data?.result || !Array.isArray(data.result) || data.result.length === 0) {
      return null;
    }
    const userRole = String(user?.role || "").toUpperCase();
    return (
      data.result.find((item: any) => String(item?.role || "").toUpperCase() === userRole) ||
      data.result.find((item: any) => ["ALL", "GENERAL", "COMMON"].includes(String(item?.role || "").toUpperCase())) ||
      data.result.find((item: any) => Boolean(item?.content?.trim())) ||
      null
    );
  }, [data?.result, user?.role]);

  const fallbackContent =
    policyType === "PRIVACY_POLICY" ? DEFAULT_PRIVACY_POLICY_HTML : DEFAULT_TERMS_HTML;

  const content = DataResult?.content?.trim() ? DataResult.content : fallbackContent;
  const title =
    DataResult?.title ??
    (policyType === "PRIVACY_POLICY" ? "Privacy Policy" : "Terms & Conditions");

  if (isLoading) {
    return (
      <div className="common-container bg-white rounded-2xl border-accent shadow-md p-10">
        <div className="text-center text-gray-500">Loading policy...</div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="common-container bg-white rounded-2xl border-accent shadow-md p-10">
        <div className="text-center space-y-3">
          <p className="text-red-600 font-medium">
            Failed to load policy content. Please try again later.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            className="rounded-full px-6"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="common-container bg-white rounded-2xl border-accent shadow-md pb-6">
      <div className="w-full mx-auto flex flex-col gap-5">
        {/* Title Section */}
        <div className="px-6 pt-6 pb-2 border-b border-gray-200">
          <h1 className="text-2xl text-primary font-bold text-gray-900">
            {title}
          </h1>
        </div>
        <div
          className="px-6 text-sm prose max-w-none thin-scrollbar h-[calc(100dvh-260px)] overflow-y-auto"
          dangerouslySetInnerHTML={{ __html: content }}
        />
      </div>
    </div>
  );
};

export default Policy;
