import React, { useEffect, useState } from "react";
import { Label } from "../../ui/label";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import { Button } from "../../ui/button";
import { toast } from "../../../custom-hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../ui/select";
import { useLocation, useNavigate } from "react-router-dom";
import { FormError } from "../../errors";
import { Required } from "../../ui/miscellenious";
import {
  addTermsAndPrivacyApi,
  getTermsAndPrivacyApi,
} from "../../../actions/cms/faq";

const Editor = React.lazy(() => import("../../../components/Layout/Editor"));

const TermsConditionsAndPrivacyPolicyAdminForm = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { name, description, _id } = location.state || {};
  const [privacyPolicyData, setPrivacyPolicyData] = useState<{
    title: string;
    role: string;
    description: string;
  }>({
    title: name || "",
    role: "",
    description: description || "",
  });
  const [errors, setErrors] = useState({
    title: "",
    description: "",
    role: "",
  });

  const memberRoles = [
    {
      id: 0,
      value: "TENANT",
      title: "Tenant",
    },
    {
      id: 1,
      value: "LANDLORD",
      title: "Property Owner",
    },
    {
      id: 2,
      value: "PROPERTY MANAGER",
      title: "Property Manager",
    },
  ];

  // Determine type based on current path
  const getPolicyType = () => {
    const path = location.pathname;
    if (path.includes("/privacy-policy/edit") || path.includes("/privacy-policy/create")) {
      return "PRIVACY_POLICY";
    }
    if (path.includes("/terms-and-conditions/edit") || path.includes("/terms-and-conditions/create")) {
      return "TERMS_AND_CONDITIONS";
    }
    if (path.includes("/support/edit") || path.includes("/support/create")) {
      return "SUPPORT";
    }
    return "PRIVACY_POLICY";
  };
  const policyType = getPolicyType();
  const policyLabel =
    policyType === "PRIVACY_POLICY"
      ? "Privacy Policy"
      : policyType === "TERMS_AND_CONDITIONS"
        ? "Terms & Conditions"
        : "Support";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["privecy-n-terms", policyType],
    queryFn: () => getTermsAndPrivacyApi(policyType),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });
  // const content: string = data?.result ? data?.result?.content : "";
  // console.log(data, "<-=-- in form content");

  // getLegalTerms returns an array of docs (one per role); pick the one for the selected role
  const legalDocs: any[] = Array.isArray(data?.result) ? data.result : [];
  const selectedDoc =
    legalDocs.find((doc: any) => doc?.role === privacyPolicyData.role) ??
    legalDocs[0];

  useEffect(() => {
    if (selectedDoc) {
      setPrivacyPolicyData((prev) => ({
        title: selectedDoc.title || "",
        description: selectedDoc.content || "",
        role: prev.role || selectedDoc.role || "",
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDoc?._id]);

  const { mutate: EditTermsAndPrivacy, isPending } = useMutation({
    mutationFn: (payload: {
      title: string;
      type: string;
      content: string;
      role: string;
    }) => addTermsAndPrivacyApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["privecy-n-terms"] });
      toast({
        title: `Terms and Privacy Policy Updated`,
        description: `The terms and privacy policy has been successfully updated.`,
        variant: "success",
      });
      redirectToList();
    },
    onError: (error) => {
      toast({
        title: `Failed to Update Terms and Privacy Policy`,
        description: `An error occurred while updating the terms and privacy policy. Please try again.`,
        variant: "error",
      });
    },
  });

  const redirectToList = () => {
    navigate(`/${policyType.toLowerCase().replace(/_/g, "-")}`);
  };

  //submit
  const handleSaveBtn = () => {
    console.log(privacyPolicyData, "privacyPolicyData");
    setErrors({ title: "", description: "", role: "" });

    const title = privacyPolicyData.title.trim();
    const description = privacyPolicyData.description.trim();

    if (!privacyPolicyData.role) {
      setErrors((prev) => ({ ...prev, role: "Role is required" }));
      return;
    }

    let hasError = false;

    if (!title) {
      setErrors((prev) => ({ ...prev, title: "Title is required" }));
      hasError = true;
    }

    if (!description || description === "<p></p>" || description === "") {
      setErrors((prev) => ({ ...prev, description: "Content is required" }));
      hasError = true;
    }

    if (!privacyPolicyData.role) {
      setErrors((prev) => ({ ...prev, role: "Role is required" }));
      hasError = true;
    }

    if (hasError) return;

    const payload = {
      title: title,
      content: description,
      type: policyType,
      role: privacyPolicyData.role,
    };

    EditTermsAndPrivacy(payload);
  };

  //data load
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setErrors((prev) => ({ ...prev, [name]: "" }));
    if (name === "title" && value?.length > 100) return;
    if (name === "description" && value?.length > 1000) return;
    setPrivacyPolicyData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <div className="p-2 sm:p-4 max-w-5xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={redirectToList}
            className="text-xs font-medium text-[#2B52BA] hover:underline mb-1.5 inline-flex items-center gap-1 cursor-pointer"
          >
            &larr; Back to {policyLabel}
          </button>
          <h1 className="text-2xl font-bold text-slate-900">
            Edit {policyLabel}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Update the title, target member role, and rich-text content below.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-6 bg-white p-6 sm:p-8 rounded-2xl shadow-xs border border-slate-200/90">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="name" className="text-sm font-semibold text-slate-700">
                Title <Required />
              </Label>
              <Input
                name="title"
                onChange={handleChange}
                value={privacyPolicyData?.title}
                type="text"
                className="h-11 rounded-xl border-slate-300 px-3.5 text-sm"
                placeholder={`Enter ${policyLabel} Title`}
              />
            </div>
            {errors?.title && <FormError message={errors?.title} />}
          </div>

          <div className="flex flex-col gap-2 w-full">
            <Label htmlFor="role" className="text-sm font-semibold text-slate-700">
              Role Type <Required />
            </Label>
            <Select
              onValueChange={(v) => {
                setPrivacyPolicyData((p) => ({
                  ...p,
                  role: v as string,
                }));
                setErrors((prev) => ({ ...prev, role: "" }));
              }}
              value={privacyPolicyData?.role}
            >
              <SelectTrigger
                className={
                  errors.role
                    ? "border-destructive h-11 rounded-xl"
                    : "w-full h-11 py-0 rounded-xl bg-white border-slate-300 shadow-none"
                }
              >
                <SelectValue placeholder="Select Member Role" />
              </SelectTrigger>
              <SelectContent>
                {memberRoles?.map((role) => (
                  <SelectItem key={role?.id} value={role?.value}>
                    {role?.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.role && (
              <p className="text-sm text-destructive">{errors.role}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <Label htmlFor="description" className="text-sm font-semibold text-slate-700">
            {policyType === "PRIVACY_POLICY"
              ? "Privacy Policy"
              : "Terms and Conditions"}{" "}
            Content <Required />
          </Label>
          <div className="w-full rounded-xl overflow-hidden">
            <React.Suspense
              fallback={
                <div className="h-[460px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-sm text-slate-500">
                  Loading editor...
                </div>
              }
            >
              <Editor
                value={privacyPolicyData?.description}
                onChange={(content: string) =>
                  setPrivacyPolicyData((prev) => ({
                    ...prev,
                    description: content,
                  }))
                }
              />
            </React.Suspense>
          </div>
          {errors?.description && <FormError message={errors?.description} />}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={redirectToList}
            className="rounded-full px-6 h-10 cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            disabled={isPending}
            onClick={() => {
              handleSaveBtn();
            }}
            className="cursor-pointer text-white rounded-full px-7 h-10 bg-[#2B52BA] hover:bg-[#234399]"
          >
            {isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default TermsConditionsAndPrivacyPolicyAdminForm;
