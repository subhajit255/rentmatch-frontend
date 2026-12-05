import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "../../../custom-hooks/use-toast";
import { URL as API_BASE_URL } from "../../../actions";

// import PropertyBasics from "./propertyBasics";
const PropertyBasics = lazy(() => import("./propertyBasics"));
import PropertyDetails from "./propertydetails";
import PropertyFeatures from "./propertyFeatures";
import InteriorFeatures from "./interiorFeatures";
import OutdoorFeatures from "./outdoorFeatures";
import AdditionalInformation from "./additionalInformation";
import PropertyDocument from "./propertydocument";
import { addPropertyValidateSchema } from "../../../schemas/property";

import { Button } from "../../ui/button";
import {
  addPropertyApi,
  saveDraftPropertyApi,
  uploadDocumentsApi,
  getMasterDataProperty,
} from "../../../actions/property";

import {
  default_basics,
  defaultAccessibility,
  defaultAdditionalInformation,
  defaultDetails,
  defaultFeatures,
  defaultInterior,
  defaultOutdoor,
  owner_details_byPM,
  propertyAminities,
  propertyBasicTab,
} from "../../../constants/property";

import {
  AccessibilityState,
  basicDetailsType,
  DocItem,
  DocumentsPayload,
} from "@/src/types/property";
import { ImagePayload } from "@/src/actions/common";
import DynamicAminities from "./dynamicAminities";
import { useAuth } from "../../../context/AuthContext";
import OwnerDetailsByPM from "./ownerDetailsByPM";
import AccessibilityFeatures from "./accessibilityFeatures";
import { Checkbox } from "../../ui/checkbox";

/* ----------------------- DEFAULTS ----------------------- */

const defaultPayload = {
  is_complete: false,
  property_object_id: undefined as string | undefined,
  property_details: {
    basic: default_basics,
    rent_details: defaultDetails,
    features: defaultFeatures,
    interior: defaultInterior,
    outdoor: defaultOutdoor,
    additional_information: defaultAdditionalInformation,
  },
};

type BasicErrors = {
  property_name?: string;
  property_no?: string;
  property_type_id?: string;
  is_available_for_rent?: string;
  subrup?: string;
  state?: string;
  pincode?: string;
  full_address?: string;

  weekly_rent_price?: string;
  monthly_rent_price?: any;
  bond_or_security_deposit?: string;
  available_from?: string;
  rent_details_lease_terms?: string;

  no_of_bedrooms?: string;
  no_of_bathrooms?: string;
  parking?: string;
  land_size?: string;
  floor_area?: string;
};

const PropertyAddForm = () => {
  const { state } = useLocation();
  const {
    property_details,
    property_owner,
    _id,
    is_complete,
    owner_authority_confirmed: initialAuthorityConfirmed,
    status: initialStatus,
  } = state || {};
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, token, loading } = useAuth();
  const isDraftMode = !_id || initialStatus === "DRAFT";
  const draftIdRef = useRef<string | undefined>(_id);
  const submittedRef = useRef<boolean>(false);
  const draftTimerRef = useRef<NodeJS.Timeout | null>(null);
  const latestPayloadRef = useRef<any>(null);
  const hasMeaningfulDataRef = useRef<boolean>(false);
  const [draftSavedAt, setDraftSavedAt] = useState<Date | null>(null);
  const [isScanningImages, setIsScanningImages] = useState<boolean>(false);

  /* ----------------------- STATE ----------------------- */

  const [property, setProperty] = useState(defaultPayload);
  const [basicDetails, setBasicDetails] = useState(default_basics);
  const [rentDetails, setRentDetails] = useState(defaultDetails);
  const [propertyFeatures, setPropertyFeatures] = useState(defaultFeatures);
  const [accessibility, setAccessibility] =
    useState<AccessibilityState>(defaultAccessibility);
  const [ownerAuthorityConfirmed, setOwnerAuthorityConfirmed] =
    useState<boolean>(Boolean(initialAuthorityConfirmed));
  const [interiorPayload, setInteriorPayload] = useState(defaultInterior);
  const [outdoorPayload, setOutdoorPayload] = useState(defaultOutdoor);
  // const [aminityDataState, SetAminityDataState] = useState(propertyAminities);
  const [basicErrors, setBasicErrors] = useState<BasicErrors>({});
  const [additionalInfo, setAdditionalInfo] = useState(
    defaultAdditionalInformation,
  );
  const [ownerInfo, setOwnerInfo] = useState(owner_details_byPM);

  const [documents, setDocuments] = useState<DocumentsPayload>({
    images: [],
    videos: [],
    floor_plans: [],
  });

  /* ----------------------- PREFILL (EDIT MODE) ----------------------- */

  useEffect(() => {
    if (!property_details) return;
    console.log(property_details, "<-----property_details");

    setProperty({
      is_complete,
      property_object_id: _id,
      property_details,
    });

    setBasicDetails({
      ...default_basics,
      ...property_details.basic,
      property_type_id:
        property_details.basic.property_type_id?._id ??
        property_details.basic.property_type_id,
    });

    // setRentDetails(property_details.rent_details ?? defaultDetails);
    setRentDetails({
      ...defaultDetails, // fallback defaults
      ...property_details.rent_details, // override with real data
      weekly_rent_price:
        property_details.rent_details?.weekly_rent_price != null
          ? String(property_details.rent_details.weekly_rent_price)
          : "",
      bond_or_security_deposit:
        property_details.rent_details?.bond_or_security_deposit != null
          ? String(property_details.rent_details.bond_or_security_deposit)
          : "",
      available_from: property_details.rent_details?.available_from
        ? new Date(property_details.rent_details?.available_from)
        : null,
    });
    // setPropertyFeatures(property_details.features ?? defaultFeatures);
    setPropertyFeatures({
      ...defaultFeatures,
      ...property_details.features,
      no_of_bedrooms: String(property_details.features?.no_of_bedrooms ?? ""),
      no_of_bathrooms: String(property_details.features?.no_of_bathrooms ?? ""),
      no_of_garage: String(property_details.features?.no_of_garage ?? ""),
      land_size: String(property_details.features?.land_size ?? ""),
      floor_area: String(property_details.features?.floor_area ?? ""),
    });
    setAccessibility({
      ...defaultAccessibility,
      ...(property_details.accessibility || {}),
      narrowest_doorway_mm:
        property_details.accessibility?.narrowest_doorway_mm != null
          ? String(property_details.accessibility.narrowest_doorway_mm)
          : "",
    });
    setOwnerAuthorityConfirmed(Boolean(initialAuthorityConfirmed));
    setInteriorPayload(property_details.interior ?? defaultInterior);
    setOutdoorPayload(property_details.outdoor ?? defaultOutdoor);
    // SetAminityDataState(
    //   property_details.amenities_features ?? propertyAminities,
    // );
    setAdditionalInfo(
      property_details.additional_information ?? defaultAdditionalInformation,
    );

    setOwnerInfo(property_owner ?? owner_details_byPM);
    setDocuments(
      property_details.documents ?? {
        images: [],
        videos: [],
        floor_plans: [],
      },
    );
  }, [_id, is_complete, property_details]);

  // useEffect(() => {
  //   console.log("documents in addproperty ::: ", documents);
  // }, [documents]);

  /* ----------------------- MUTATIONS ----------------------- */

  const uploadDocumentsMutation = useMutation({
    mutationFn: uploadDocumentsApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["property"] });
      queryClient.invalidateQueries({ queryKey: ["allProperty"] });
      navigate("/my-properties");
    },
  });

  const savePropertyMutation = useMutation({
    mutationFn: addPropertyApi,
    onSuccess: (res) => {
      console.log("res ::: ", res);
      queryClient.invalidateQueries({ queryKey: ["propertyDetails"] });
      queryClient.invalidateQueries({ queryKey: ["property"] });
      queryClient.invalidateQueries({ queryKey: ["allProperty"] });
      const propertyId = res?.data?._id;
      if (!propertyId) return;

      setProperty((prev) => ({
        ...prev,
        property_object_id: propertyId,
      }));
      console.log("documents ::: ", documents);

      const newImages =
        (documents.images.filter(
          (item) => item.data instanceof File,
        ) as ImagePayload[]) ?? [];
      const newVideos =
        (documents.videos.filter(
          (item) => item.data instanceof File,
        ) as ImagePayload[]) ?? [];
      const newFloorPlans =
        (documents.floor_plans.filter(
          (item) => item.data instanceof File,
        ) as ImagePayload[]) ?? [];

      if (newImages.length || newVideos.length || newFloorPlans.length) {
        uploadDocumentsMutation.mutate({
          images: newImages,
          videos: newVideos,
          floor_plans: newFloorPlans,
          property_object_id: propertyId,
        });
      } else {
        navigate("/my-properties");
      }
    },
    onError: (err) => {
      submittedRef.current = false;
      console.error("Property save failed:", err);
    },
  });

  const getRetainedDocuments = () => ({
    images: (documents.images || [])
      .filter((item: any) => !(item.data instanceof File) && item.url)
      .map((item: any) => ({
        url: item.url,
        name: item.name,
        ...(item._id ? { _id: item._id } : {}),
      })),
    videos: (documents.videos || [])
      .filter((item: any) => !(item.data instanceof File) && item.url)
      .map((item: any) => ({
        url: item.url,
        name: item.name,
        ...(item._id ? { _id: item._id } : {}),
      })),
    floor_plans: (documents.floor_plans || [])
      .filter((item: any) => !(item.data instanceof File) && item.url)
      .map((item: any) => ({
        url: item.url,
        name: item.name,
        ...(item._id ? { _id: item._id } : {}),
      })),
  });

  const buildPropertyPayload = () => ({
    ...property,
    ...(draftIdRef.current
      ? { property_object_id: draftIdRef.current, _id: draftIdRef.current }
      : {}),
    owner_authority_confirmed: ownerAuthorityConfirmed,
    property_owner: ownerInfo,
    property_details: {
      basic: basicDetails,
      rent_details: rentDetails,
      features: propertyFeatures,
      accessibility,
      interior: interiorPayload,
      outdoor: outdoorPayload,
      // amenities_features: aminityDataState,
      amenities_features: [],
      additional_information: additionalInfo,
      documents: getRetainedDocuments(),
    },
  });

  const checkHasMeaningfulData = (payload: any) => {
    const b = payload?.property_details?.basic || {};
    const r = payload?.property_details?.rent_details || {};
    const f = payload?.property_details?.features || {};
    const acc = payload?.property_details?.accessibility || {};
    const add = payload?.property_details?.additional_information || {};
    const intr = payload?.property_details?.interior || {};
    const out = payload?.property_details?.outdoor || {};
    const hasBasic = Boolean(
      b.listing_headline?.trim() ||
      b.property_name?.trim() ||
      b.property_type_id ||
      b.subrup?.trim() ||
      b.state?.trim() ||
      b.pincode?.trim() ||
      b.full_address?.trim(),
    );
    const hasRent = Boolean(
      Number(r.weekly_rent_price) > 0 ||
      Number(r.weekly_rent) > 0 ||
      Number(r.rent_amount) > 0 ||
      Number(r.monthly_rent) > 0,
    );
    const hasFeatures = Boolean(
      Number(f.no_of_bedrooms) > 0 ||
      Number(f.no_of_bathrooms) > 0 ||
      Number(f.bedrooms) > 0 ||
      Number(f.bathrooms) > 0,
    );
    const hasAccessibility = Boolean(
      acc.is_disability_friendly ||
      (Array.isArray(acc.features) && acc.features.length > 0),
    );
    const hasAdditional = Boolean(
      add.description?.trim() ||
      add.property_description?.trim() ||
      add.summary?.trim(),
    );
    const hasInterior = Object.values(intr).some(
      (arr: any) => Array.isArray(arr) && arr.length > 0,
    );
    const hasOutdoor = Object.values(out).some(
      (arr: any) => Array.isArray(arr) && arr.length > 0,
    );
    return (
      hasBasic ||
      hasRent ||
      hasFeatures ||
      hasAdditional ||
      hasInterior ||
      hasOutdoor
    );
    return (
      hasBasic ||
      hasRent ||
      hasFeatures ||
      hasAccessibility ||
      hasAdditional ||
      hasInterior ||
      hasOutdoor
    );
  };

  const persistDraftKeepalive = (payload: any) => {
    if (!isDraftMode || submittedRef.current || !hasMeaningfulDataRef.current)
      return;
    const token =
      localStorage.getItem("auth_token") ||
      localStorage.getItem("token") ||
      localStorage.getItem("@jwt");
    const draftPayload = { ...payload, status: "DRAFT" };
    fetch(`${API_BASE_URL}api/v1/property/save-draft`, {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(draftPayload),
    }).catch(() => {});
  };

  const saveDraftMutation = useMutation({
    mutationFn: saveDraftPropertyApi,
    onSuccess: (res) => {
      const savedId = res?.data?._id;
      if (savedId) {
        draftIdRef.current = savedId;
        latestPayloadRef.current = {
          ...latestPayloadRef.current,
          property_object_id: savedId,
          _id: savedId,
        };
      }
      setDraftSavedAt(new Date());
    },
    onError: (err) => {
      console.error("Draft save failed:", err);
    },
  });

  useEffect(() => {
    if (!isDraftMode || submittedRef.current) return;
    const payload = buildPropertyPayload();
    latestPayloadRef.current = payload;
    const meaningful = checkHasMeaningfulData(payload);
    hasMeaningfulDataRef.current = meaningful;
    if (!meaningful) return;

    if (draftTimerRef.current) {
      clearTimeout(draftTimerRef.current);
    }
    draftTimerRef.current = setTimeout(() => {
      if (!submittedRef.current && hasMeaningfulDataRef.current) {
        saveDraftMutation.mutate({
          ...latestPayloadRef.current,
          status: "DRAFT",
        });
      }
    }, 2500);

    return () => {
      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
      }
    };
  }, [
    isDraftMode,
    property,
    ownerInfo,
    basicDetails,
    rentDetails,
    propertyFeatures,
    accessibility,
    ownerAuthorityConfirmed,
    interiorPayload,
    outdoorPayload,
    additionalInfo,
    documents,
  ]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
      }
      persistDraftKeepalive(latestPayloadRef.current);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
      }
      persistDraftKeepalive(latestPayloadRef.current);
    };
  }, [isDraftMode]);

  const handleSaveDraft = async () => {
    const payload = buildPropertyPayload();
    if (!checkHasMeaningfulData(payload)) {
      toast({
        title: "Empty Draft",
        description:
          "Please enter at least one property detail before saving as draft.",
        variant: "error",
      });
      return;
    }
    if (draftTimerRef.current) {
      clearTimeout(draftTimerRef.current);
    }
    try {
      const res = await saveDraftPropertyApi({ ...payload, status: "DRAFT" });
      const savedId = res?.data?._id;
      if (savedId) {
        draftIdRef.current = savedId;
      }
      submittedRef.current = true;
      setDraftSavedAt(new Date());
      toast({
        title: "Draft Saved",
        description: "Property saved as draft.",
        variant: "success",
      });
      navigate("/my-properties");
    } catch (err) {
      console.error("Manual draft save failed:", err);
      toast({
        title: "Save Failed",
        description: "Failed to save draft.",
        variant: "error",
      });
    }
  };

  /* ----------------------- SUBMIT ----------------------- */
  const setErrorMessage = (zodErrors: any) => {
    const errors: BasicErrors = {};
    if (zodErrors && Array.isArray(zodErrors)) {
      zodErrors.forEach((issue) => {
        const fieldName = issue.path[
          issue.path.length - 1
        ] as keyof BasicErrors;

        if (!errors[fieldName]) {
          errors[fieldName] = issue.message;
        }
      });
    }

    // Update your state
    setBasicErrors(errors);

    console.log(errors, "<--- Processed Zod Errors");

    // Return true if no errors, false if errors exist
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = () => {
    const payload = {
      ...buildPropertyPayload(),
      status:
        property_details?.status === "APPROVED" ? "APPROVED" : "SUBMITTED",
    };
    console.log(payload, "<----Payload");
    const validation = addPropertyValidateSchema.safeParse(payload);
    // console.log(validation?.error?.issues, "<---validate ");
    if (!validation.success) {
      setErrorMessage(validation.error.issues);
    } else {
      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
      }
      submittedRef.current = true;
      setBasicErrors({});
      savePropertyMutation.mutate(payload);
    }
  };

  /* ----- LOAD MASTER DATA ----------*/
  const {
    data: masterData,
    isLoading: isMasterLoading,
    isError: isMasterError,
    error: masterError,
  } = useQuery({
    queryKey: ["masterPropertyData"],
    queryFn: getMasterDataProperty,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });

  // console.log(masterData?.result?.outdoor_features, "<---masterData?.result?.outdoor_features")

  /* ----------------------- RENDER TAB ----------------------- */

  const renderComponent = useCallback(
    (id: string) => {
      if (isMasterLoading) {
        return <div>Loading...</div>;
      }

      if (isMasterError) {
        return <div>Error...</div>;
      }
      switch (id) {
        case "0": {
          return (
            <Suspense fallback={<div>Loading form sections...</div>}>
              <PropertyBasics
                basicDetails={basicDetails}
                setBasicDetails={setBasicDetails}
                MasterValues={!isMasterLoading ? masterData?.result : null}
                errors={basicErrors}
                setErrors={setBasicErrors}
              />
            </Suspense>
          );
        }
        case "1":
          return (
            <PropertyDetails
              rentDetails={rentDetails}
              setRentDetails={setRentDetails}
              errors={basicErrors}
              setErrors={setBasicErrors}
            />
          );
        case "2":
          return (
            <PropertyFeatures
              propertyFeatures={propertyFeatures}
              setPropertyFeatures={setPropertyFeatures}
              errors={basicErrors}
              setErrors={setBasicErrors}
            />
          );
        case "9":
          return (
            <AccessibilityFeatures
              accessibility={accessibility}
              setAccessibility={setAccessibility}
            />
          );
        case "3":
          return (
            <InteriorFeatures
              interiorPayload={interiorPayload}
              setInteriorPayload={setInteriorPayload}
              MasterValues={!isMasterLoading ? masterData?.result : null}
              errors={basicErrors}
              setErrors={setBasicErrors}
            />
          );
        case "4": {
          return (
            <OutdoorFeatures
              outdoorPayload={outdoorPayload}
              setOutdoorPayload={setOutdoorPayload}
              outdoorMaster={!isMasterLoading ? masterData?.result : null}
              errors={basicErrors}
              setErrors={setBasicErrors}
            />
          );
        }
        // case "5":
        //   return (
        //     <DynamicAminities
        //       aminityDataState={aminityDataState}
        //       SetAminityDataState={SetAminityDataState}
        //     />
        //   );
        case "6":
          return (
            <AdditionalInformation
              additionalInfo={additionalInfo}
              setAdditionalInfo={setAdditionalInfo}
            />
          );
        case "7":
          return (
            <PropertyDocument
              documents={documents}
              setDocuments={setDocuments}
              onScanningChange={setIsScanningImages}
            />
          );

        case "8":
          if (user?.role === "PROPERTY MANAGER") {
            return (
              <OwnerDetailsByPM
                ownerInfo={ownerInfo}
                setOwnerInfo={setOwnerInfo}
              />
            );
          }
        default:
          return null;
      }
    },
    [
      basicDetails,
      rentDetails,
      propertyFeatures,
      accessibility,
      ownerAuthorityConfirmed,
      interiorPayload,
      outdoorPayload,
      // aminityDataState,
      additionalInfo,
      ownerInfo,
      documents,
      basicErrors,
      isMasterLoading,
    ],
  );

  const isSaving =
    savePropertyMutation.isPending ||
    uploadDocumentsMutation.isPending ||
    isScanningImages;

  /* ----------------------- UI ----------------------- */

  return (
    <div className="flex flex-col gap-6 my-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">
          {property_details ? "Edit property" : "Add property"}
        </h1>
        {isDraftMode && draftSavedAt && (
          <span className="text-xs font-medium text-primary bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">
            Draft autosaved{" "}
            {draftSavedAt.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        )}
      </div>
      {property_details?.status === "REJECTED" && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <div className="font-semibold">
            This property was rejected by Admin
          </div>
          {property_details?.rejection_reason && (
            <div className="mt-1">
              Reason: {property_details.rejection_reason}
            </div>
          )}
          <div className="mt-1 text-xs text-rose-700">
            Please update the property details below and save to resubmit it for
            admin review.
          </div>
        </div>
      )}
      <div className="flex flex-col gap-6">
        {propertyBasicTab
          .filter((tab) => {
            if (tab.id === "8") {
              return user?.role === "PROPERTY MANAGER";
            }
            return true;
          })
          .map((tab) => (
            <div
              key={tab.id}
              className="bg-white rounded-lg shadow-sm hover:shadow-lg p-6 flex flex-col gap-5"
            >
              <div className="text-xl font-medium text-primary px-2">
                {tab.tab}
              </div>
              <div className="px-4 mt-4">{renderComponent(tab.id)}</div>
            </div>
          ))}
      </div>

      {/* Review and publish */}
      <div className="bg-white rounded-lg shadow-sm p-6 flex flex-col gap-4">
        <div className="text-xl font-medium text-primary px-2">
          Review and publish
        </div>
        <div className="px-2 space-y-3">
          <label
            htmlFor="owner-authority-confirm"
            className="flex items-center gap-3 rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 cursor-pointer"
          >
            <Checkbox
              id="owner-authority-confirm"
              checked={ownerAuthorityConfirmed}
              onChangeCapture={(e: any) => {
                setOwnerAuthorityConfirmed(Boolean(e.target?.checked));
                setBasicErrors((prev: any) => ({
                  ...prev,
                  owner_authority_confirmed: "",
                }));
              }}
            />
            <span className="text-sm text-slate-800 font-medium">
              I own this property or I am authorised by the owner to advertise
              it for rent.
            </span>
          </label>
          {(basicErrors as any)?.owner_authority_confirmed && (
            <p className="text-xs text-red-500">
              {(basicErrors as any).owner_authority_confirmed}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Status flow:</span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
              Draft
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
              Submitted for Admin review
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
              Approved
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        {isDraftMode && draftSavedAt && (
          <span className="text-xs text-gray-500 mr-auto">
            Draft saved at{" "}
            {draftSavedAt.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        )}
        {isDraftMode && (
          <Button
            variant="outline"
            disabled={isSaving || saveDraftMutation.isPending}
            onClick={handleSaveDraft}
          >
            {saveDraftMutation.isPending ? "Saving Draft..." : "Save as draft"}
          </Button>
        )}
        <Button variant="secondary" disabled={isSaving} onClick={handleSubmit}>
          {isSaving
            ? `Saving & ${property_details ? "editing" : "submitting"}...`
            : `Save & ${property_details ? "update" : "submit"} property`}
        </Button>
      </div>
      {basicErrors && Object.keys(basicErrors).length > 0 && (
        <p className="flex justify-end text-sm text-red-500">
          {basicErrors[Object.keys(basicErrors)[0] as keyof BasicErrors]}
        </p>
      )}
    </div>
  );
};

export default PropertyAddForm;
