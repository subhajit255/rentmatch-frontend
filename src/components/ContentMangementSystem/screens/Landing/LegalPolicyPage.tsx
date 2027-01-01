import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { getTermsAndPrivacyApi } from "../../../../actions/cms/faq";

const LegalPolicyPage: React.FC = () => {
  const { pathname } = useLocation();

  const policyType = useMemo(() => {
    if (pathname.includes("terms-and-condition")) return "TERMS_AND_CONDITIONS";
    if (pathname.includes("support")) return "SUPPORT";
    return "PRIVACY_POLICY";
  }, [pathname]);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["public-legal", policyType],
    queryFn: () => getTermsAndPrivacyApi(policyType),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });

  const doc = useMemo(() => {
    if (!Array.isArray(data?.result) || data.result.length === 0) return null;
    return data.result[0];
  }, [data]);

  const title =
    doc?.title ||
    (policyType === "PRIVACY_POLICY"
      ? "Privacy Policy"
      : policyType === "SUPPORT"
        ? "Support"
        : "Terms & Conditions");
  const htmlContent = doc?.content || "";
  const showSkeleton = isLoading || isFetching || !htmlContent;

  return (
    <section className="w-full bg-slate-50 py-14 px-4 sm:px-6 lg:px-8 min-h-[70vh]">
      <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-100 shadow-sm p-6 sm:p-10">
        <div className="border-b border-slate-100 pb-5 mb-6 flex items-center justify-between gap-4">
          {showSkeleton && !doc?.title ? (
            <div className="h-8 w-56 bg-slate-200/80 rounded-lg animate-pulse" />
          ) : (
            <h1 className="text-2xl sm:text-3xl font-extrabold text-primary">
              {title}
            </h1>
          )}
          {isError && (
            <button
              type="button"
              onClick={() => refetch()}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>

        {showSkeleton ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-4 bg-slate-100 rounded w-11/12" />
            <div className="h-4 bg-slate-100 rounded w-full" />
            <div className="h-4 bg-slate-100 rounded w-4/5" />
            <div className="h-5 bg-slate-200/70 rounded w-48 mt-6" />
            <div className="h-4 bg-slate-100 rounded w-full" />
            <div className="h-4 bg-slate-100 rounded w-5/6" />
            <div className="h-4 bg-slate-100 rounded w-3/4" />
            <div className="h-5 bg-slate-200/70 rounded w-56 mt-6" />
            <div className="h-4 bg-slate-100 rounded w-full" />
            <div className="h-4 bg-slate-100 rounded w-2/3" />
          </div>
        ) : (
          <div
            className="prose prose-slate max-w-none text-sm sm:text-base leading-relaxed text-slate-700 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:mt-6 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_p]:mb-3"
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        )}
      </div>
    </section>
  );
};

export default LegalPolicyPage;
