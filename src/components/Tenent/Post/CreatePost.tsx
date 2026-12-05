import React, { useState, useEffect, useRef, useMemo } from "react";
import { ArrowRight, MapPin, X } from "lucide-react";
import { Autocomplete, GoogleMap, MarkerF, CircleF } from "@react-google-maps/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../ui/button";
import { Label } from "../../ui/label";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../ui/select";
import { useGoogleMaps } from "../../../context/GoogleMapsProvider";
import { useAuth } from "../../../context/AuthContext";
import { getPropertyTypeList } from "../../../actions/propertyMaster";
import { addMyPostApi, updateMyPostApi } from "../../../actions/myPost";
import { createMyPostSchema } from "../../../schemas/tenant";
import { toast } from "../../../custom-hooks/use-toast";
import { FormError } from "../../errors";

type NeedLevel = "not_needed" | "preferred" | "essential";

const NEED_LEVELS: Array<{ value: NeedLevel; label: string }> = [
  { value: "not_needed", label: "Not needed" },
  { value: "preferred", label: "Preferred" },
  { value: "essential", label: "Essential" },
];

const HOME_NEED_ITEMS = [
  { key: "air_conditioning", label: "Air conditioning", amenityLabel: "Air Conditioning" },
  { key: "dishwasher", label: "Dishwasher", amenityLabel: "Dishwasher" },
  { key: "internal_laundry", label: "Internal laundry", amenityLabel: "Internal Laundry" },
  { key: "backyard_or_courtyard", label: "Backyard or courtyard", amenityLabel: "Garden/Courtyard" },
  { key: "off_street_parking", label: "Off-street parking", amenityLabel: "Parking" },
  { key: "fully_fenced_yard", label: "Fully fenced yard", amenityLabel: "Fully Fenced Yard" },
] as const;

const ACCESSIBILITY_ITEMS = [
  { key: "step_free_entry", label: "Step-free entry", amenityLabel: "Step-free entry" },
  { key: "wide_doorways", label: "Wide doorways", amenityLabel: "Wide doorways" },
  { key: "accessible_bathroom", label: "Accessible bathroom", amenityLabel: "Accessible bathroom" },
  { key: "lift_access", label: "Lift access", amenityLabel: "Lift Access" },
  { key: "accessible_parking", label: "Accessible parking", amenityLabel: "Accessible parking" },
  { key: "handrails", label: "Handrails", amenityLabel: "Handrails" },
] as const;

const LEASE_TERM_OPTIONS = ["6 months", "12 months", "18 months", "24 months", "Flexible"];
const RADIUS_OPTIONS = [
  { value: 2, label: "Within 2 km" },
  { value: 5, label: "Within 5 km" },
  { value: 10, label: "Within 10 km" },
  { value: 15, label: "Within 15 km" },
  { value: 25, label: "Within 25 km" },
  { value: 50, label: "Within 50 km" },
];
const FLEXIBILITY_OPTIONS = ["Exact dates", "A little flexible", "Very flexible"];
const PET_OPTIONS = [
  "No pets",
  "One small dog",
  "Dog",
  "Cat",
  "Dog & Cat",
  "Other",
];
const SMOKING_OPTIONS = ["Non-smoker", "Outside only", "Smoker"];
const FURNISHING_OPTIONS = ["Unfurnished", "Partly furnished", "Furnished"];

const DEFAULT_CENTER = { lat: -33.8688, lng: 151.2093 }; // Sydney, AU

const defaultHomeNeeds: Record<string, NeedLevel> = {
  air_conditioning: "not_needed",
  dishwasher: "not_needed",
  internal_laundry: "not_needed",
  backyard_or_courtyard: "not_needed",
  off_street_parking: "not_needed",
  fully_fenced_yard: "not_needed",
};

const defaultAccessibilityNeeds: Record<string, NeedLevel> = {
  step_free_entry: "not_needed",
  wide_doorways: "not_needed",
  accessible_bathroom: "not_needed",
  lift_access: "not_needed",
  accessible_parking: "not_needed",
  handrails: "not_needed",
};

const formatDateInput = (val?: string | Date | null) => {
  if (!val) return "";
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  // Handle DD-MM-YYYY legacy strings
  const ddmmyyyy = str.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
  const d = new Date(str);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

const formatDisplayDate = (val?: string) => {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return val;
  return d.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
};

type SuburbPin = {
  label: string;
  lat: number;
  lng: number;
};

const CreatePost = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { isLoaded: mapsLoaded } = useGoogleMaps();

  const state: any = location.state || {};
  const isEditMode = Boolean(state?._id);

  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const [suburbInput, setSuburbInput] = useState("");
  const [suburbPins, setSuburbPins] = useState<SuburbPin[]>([]);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(DEFAULT_CENTER);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    subject: "",
    about_post: "",
    property_type_object_id: "",
    lease_term: "12 months",
    start_price: "",
    end_price: "",
    bedrooms: "",
    bathrooms: "",
    garages: "",
    adults: "2",
    children: "0",
    preferred_suburbs: [] as string[],
    search_radius_km: 5,
    latitude: "",
    longitude: "",
    move_in_from: "",
    move_in_by: "",
    move_in_flexibility: "A little flexible",
    pets: "No pets",
    smoking_preference: "Non-smoker",
    furnishing: "Unfurnished",
    home_needs: { ...defaultHomeNeeds },
    requires_disability_friendly_home: false,
    accessibility_needs: { ...defaultAccessibilityNeeds },
    share_accessibility_consent: false,
    privacy_consent: false,
  });

  // Hydrate when editing existing post or draft
  useEffect(() => {
    if (!state?._id) return;

    const existingSuburbs: string[] = Array.isArray(state.preferred_suburbs) && state.preferred_suburbs.length
      ? state.preferred_suburbs
      : state.location
      ? [state.location]
      : [];

    const existingHomeNeeds = { ...defaultHomeNeeds, ...(state.home_needs || {}) };
    // Derive from legacy amenities if home_needs wasn't stored
    if (!state.home_needs && Array.isArray(state.amenities)) {
      HOME_NEED_ITEMS.forEach((item) => {
        if (state.amenities.includes(item.amenityLabel)) {
          existingHomeNeeds[item.key] = "preferred";
        }
      });
    }

    const existingAccessibility = { ...defaultAccessibilityNeeds, ...(state.accessibility_needs || {}) };
    if (!state.accessibility_needs && Array.isArray(state.amenities)) {
      ACCESSIBILITY_ITEMS.forEach((item) => {
        if (state.amenities.includes(item.amenityLabel)) {
          existingAccessibility[item.key] = "preferred";
        }
      });
    }

    const lat = Number(state.latitude);
    const lng = Number(state.longitude);
    if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
      setMapCenter({ lat, lng });
      if (existingSuburbs[0]) {
        setSuburbPins([{ label: existingSuburbs[0], lat, lng }]);
      }
    }

    setForm({
      subject: state.subject || "",
      about_post: state.about_post || "",
      property_type_object_id:
        state.property_type_object_id?._id || state.property_type_object_id || "",
      lease_term: state.lease_term || "12 months",
      start_price: state.start_price != null ? String(state.start_price) : "",
      end_price: state.end_price != null ? String(state.end_price) : "",
      bedrooms: state.bedrooms != null ? String(state.bedrooms) : "",
      bathrooms: state.bathrooms != null ? String(state.bathrooms) : "",
      garages: state.garages != null ? String(state.garages) : "",
      adults: state.adults != null ? String(state.adults) : "2",
      children: state.children != null ? String(state.children) : "0",
      preferred_suburbs: existingSuburbs,
      search_radius_km: Number(state.search_radius_km || 5),
      latitude: state.latitude ? String(state.latitude) : "",
      longitude: state.longitude ? String(state.longitude) : "",
      move_in_from: formatDateInput(state.move_in_from || state.move_in_requirements),
      move_in_by: formatDateInput(state.move_in_by),
      move_in_flexibility: state.move_in_flexibility || "A little flexible",
      pets: state.pets || "No pets",
      smoking_preference: state.smoking_preference || "Non-smoker",
      furnishing: state.furnishing || "Unfurnished",
      home_needs: existingHomeNeeds,
      requires_disability_friendly_home: Boolean(state.requires_disability_friendly_home),
      accessibility_needs: existingAccessibility,
      share_accessibility_consent: Boolean(state.share_accessibility_consent),
      privacy_consent: Boolean(state.privacy_consent),
    });
  }, [state?._id]);

  // Geocode preferred suburbs onto the map when mapsLoaded and pins are missing
  useEffect(() => {
    if (!mapsLoaded || !window.google?.maps?.Geocoder || form.preferred_suburbs.length === 0) return;

    const missing = form.preferred_suburbs.filter(
      (label) => !suburbPins.some((p) => p.label.toLowerCase() === label.toLowerCase())
    );
    if (missing.length === 0) return;

    const geocoder = new window.google.maps.Geocoder();
    missing.forEach((label) => {
      geocoder.geocode({ address: `${label}, Australia` }, (results, status) => {
        if (status === "OK" && results?.[0]?.geometry?.location) {
          const loc = results[0].geometry.location;
          const lat = loc.lat();
          const lng = loc.lng();
          setSuburbPins((prev) => {
            if (prev.some((p) => p.label.toLowerCase() === label.toLowerCase())) return prev;
            return [...prev, { label, lat, lng }];
          });
          setMapCenter({ lat, lng });
          setForm((prev) =>
            prev.latitude
              ? prev
              : { ...prev, latitude: String(lat), longitude: String(lng) }
          );
        }
      });
    });
  }, [mapsLoaded, form.preferred_suburbs]);

  const { data: propertyTypes } = useQuery({
    queryKey: ["propertyType"],
    queryFn: () => getPropertyTypeList({}),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const { mutate: createPost, isPending: isCreating } = useMutation({
    mutationFn: (payload: any) => addMyPostApi(payload),
    onSuccess: (_res, variables) => {
      queryClient.invalidateQueries({ queryKey: ["myPost"] });
      toast({
        title: variables?.status === "DRAFT" ? "Draft Saved" : "Brief Published",
        description:
          variables?.status === "DRAFT"
            ? "Your rental brief has been saved as a draft."
            : "Your rental brief is now live for matching landlords.",
        variant: "success",
      });
      navigate("/my-posts");
    },
    onError: (err: any) => {
      toast({
        title: "Failed to Save Brief",
        description: err?.response?.data?.message || "Please try again.",
        variant: "error",
      });
    },
  });

  const { mutate: updatePost, isPending: isUpdating } = useMutation({
    mutationFn: (payload: any) => updateMyPostApi(payload, state._id),
    onSuccess: (_res, variables) => {
      queryClient.invalidateQueries({ queryKey: ["myPost"] });
      queryClient.invalidateQueries({ queryKey: ["postDetails"] });
      toast({
        title: variables?.status === "DRAFT" ? "Draft Updated" : "Brief Published",
        description:
          variables?.status === "DRAFT"
            ? "Your draft brief has been updated."
            : "Your rental brief has been updated and published.",
        variant: "success",
      });
      navigate("/my-posts");
    },
    onError: (err: any) => {
      toast({
        title: "Failed to Update Brief",
        description: err?.response?.data?.message || "Please try again.",
        variant: "error",
      });
    },
  });

  const addSuburb = (rawLabel: string, coords?: { lat: number; lng: number }) => {
    const label = rawLabel.trim();
    if (!label) return;
    setErrors((prev) => ({ ...prev, preferred_suburbs: "" }));
    setForm((prev) => {
      if (prev.preferred_suburbs.some((s) => s.toLowerCase() === label.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        preferred_suburbs: [...prev.preferred_suburbs, label],
        ...(coords
          ? { latitude: String(coords.lat), longitude: String(coords.lng) }
          : {}),
      };
    });
    if (coords) {
      setSuburbPins((prev) => [...prev, { label, lat: coords.lat, lng: coords.lng }]);
      setMapCenter(coords);
    }
    setSuburbInput("");
  };

  const removeSuburb = (label: string) => {
    setForm((prev) => ({
      ...prev,
      preferred_suburbs: prev.preferred_suburbs.filter((s) => s !== label),
    }));
    setSuburbPins((prev) => prev.filter((p) => p.label !== label));
  };

  const handlePlaceChanged = () => {
    const place = autocompleteRef.current?.getPlace();
    if (!place) return;
    const comps = place.address_components || [];
    const locality =
      comps.find((c) => c.types.includes("locality"))?.long_name ||
      place.name ||
      "";
    const stateShort =
      comps.find((c) => c.types.includes("administrative_area_level_1"))?.short_name ||
      "";
    const label = [locality, stateShort].filter(Boolean).join(" ") || place.formatted_address || "";
    const lat = place.geometry?.location?.lat();
    const lng = place.geometry?.location?.lng();
    if (label) {
      addSuburb(label, lat && lng ? { lat, lng } : undefined);
    }
  };

  const buildPayload = (status: "ACTIVE" | "DRAFT") => {
    // Sync active preferred/essential needs into legacy amenities array for backward compatibility
    const syncedAmenities: string[] = [];
    HOME_NEED_ITEMS.forEach((item) => {
      if (form.home_needs[item.key] === "preferred" || form.home_needs[item.key] === "essential") {
        syncedAmenities.push(item.amenityLabel);
      }
    });
    if (form.requires_disability_friendly_home) {
      ACCESSIBILITY_ITEMS.forEach((item) => {
        if (
          form.accessibility_needs[item.key] === "preferred" ||
          form.accessibility_needs[item.key] === "essential"
        ) {
          syncedAmenities.push(item.amenityLabel);
        }
      });
    }

    const primarySuburb = form.preferred_suburbs[0] || "";
    const parts = primarySuburb.split(" ");
    const inferredState = parts.length > 1 ? parts[parts.length - 1] : null;

    return {
      subject: form.subject.trim(),
      about_post: form.about_post.trim(),
      property_type_object_id: form.property_type_object_id || null,
      lease_term: form.lease_term,
      start_price: form.start_price ? Number(form.start_price) : 0,
      end_price: form.end_price ? Number(form.end_price) : 0,
      bedrooms: form.bedrooms !== "" ? Number(form.bedrooms) : 0,
      bathrooms: form.bathrooms !== "" ? Number(form.bathrooms) : 0,
      garages: form.garages !== "" ? Number(form.garages) : 0,
      adults: Number(form.adults || 1),
      children: Number(form.children || 0),
      preferred_suburbs: form.preferred_suburbs,
      search_radius_km: Number(form.search_radius_km || 5),
      location: form.preferred_suburbs.join(", ") || null,
      rentalCityPreference: primarySuburb || null,
      rentalStatePreference: inferredState,
      latitude: form.latitude || String(mapCenter.lat),
      longitude: form.longitude || String(mapCenter.lng),
      move_in_from: form.move_in_from || null,
      move_in_by: form.move_in_by || null,
      move_in_flexibility: form.move_in_flexibility,
      move_in_requirements: form.move_in_from || null,
      pets: form.pets,
      smoking_preference: form.smoking_preference,
      furnishing: form.furnishing,
      home_needs: form.home_needs,
      requires_disability_friendly_home: form.requires_disability_friendly_home,
      accessibility_needs: form.accessibility_needs,
      share_accessibility_consent: form.share_accessibility_consent,
      privacy_consent: form.privacy_consent,
      amenities: syncedAmenities,
      status,
    };
  };

  const handleSaveDraft = () => {
    if (!form.subject.trim() && form.preferred_suburbs.length === 0) {
      toast({
        title: "Add Some Details",
        description: "Please enter at least a brief title or preferred suburb before saving a draft.",
        variant: "error",
      });
      return;
    }
    const payload = buildPayload("DRAFT");
    if (isEditMode) updatePost(payload);
    else createPost(payload);
  };

  const handlePublish = () => {
    const parsed = createMyPostSchema.safeParse({
      subject: form.subject,
      about_post: form.about_post,
      property_type_object_id: form.property_type_object_id,
      preferred_suburbs: form.preferred_suburbs,
      start_price: form.start_price,
      end_price: form.end_price,
      bedrooms: form.bedrooms,
      move_in_from: form.move_in_from,
      move_in_by: form.move_in_by,
      privacy_consent: form.privacy_consent,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      });
      setErrors(nextErrors);
      toast({
        title: "Please Check Required Fields",
        description: Object.values(nextErrors)[0] || "Some required fields are missing.",
        variant: "error",
      });
      return;
    }

    setErrors({});
    const payload = buildPayload("ACTIVE");
    if (isEditMode) updatePost(payload);
    else createPost(payload);
  };

  const renterAlias = useMemo(() => {
    const raw = (user as any)?.user_name || "";
    if (String(raw).toUpperCase().startsWith("RM-")) return `Renter ${raw.toUpperCase()} (alias)`;
    const suffix = String(user?._id || user?.id || "4812").slice(-4).toUpperCase();
    return `Renter RM-${suffix} (alias)`;
  }, [user]);

  const summaryNeeds = useMemo(() => {
    const list: string[] = [];
    HOME_NEED_ITEMS.forEach((item) => {
      if (form.home_needs[item.key] !== "not_needed") {
        list.push(item.label);
      }
    });
    if (form.requires_disability_friendly_home) {
      ACCESSIBILITY_ITEMS.forEach((item) => {
        if (form.accessibility_needs[item.key] !== "not_needed") {
          list.push(item.label);
        }
      });
    }
    return list;
  }, [form.home_needs, form.accessibility_needs, form.requires_disability_friendly_home]);

  const mapZoom = useMemo(() => {
    if (form.search_radius_km <= 2) return 13;
    if (form.search_radius_km <= 5) return 12;
    if (form.search_radius_km <= 10) return 11;
    if (form.search_radius_km <= 25) return 10;
    return 9;
  }, [form.search_radius_km]);

  const isBusy = isCreating || isUpdating;

  return (
    <div className="w-full px-1 sm:px-2 py-2 space-y-4">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          {isEditMode ? "Edit post" : "Post add"}
        </h1>
        <Button
          type="button"
          onClick={() => navigate("/my-posts")}
          className="rounded-full bg-[#2B52BA] hover:bg-[#234399] text-white text-xs font-semibold px-5 h-9 gap-1.5 cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          Back
        </Button>
      </div>

      {/* 1. BASICS */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#1E3A8A]">Basics</h2>

        <div>
          <Label className="text-xs font-semibold text-slate-700">
            Brief title <span className="text-rose-500">*</span>
          </Label>
          <Input
            value={form.subject}
            onChange={(e) => {
              setErrors((p) => ({ ...p, subject: "" }));
              setForm((p) => ({ ...p, subject: e.target.value }));
            }}
            placeholder="e.g. Quiet two-bedroom near the train"
            className="mt-1.5 h-11 rounded-xl border-slate-300"
          />
          {errors.subject && <FormError message={errors.subject} />}
        </div>

        <div>
          <Label className="text-xs font-semibold text-slate-700">
            Describe what you are looking for
          </Label>
          <Textarea
            rows={4}
            value={form.about_post}
            onChange={(e) => setForm((p) => ({ ...p, about_post: e.target.value }))}
            placeholder="Write about your brief. Do not include your name, phone, email or links."
            className="mt-1.5 rounded-xl border-slate-300"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Property type <span className="text-rose-500">*</span>
            </Label>
            <Select
              value={form.property_type_object_id}
              onValueChange={(v) => {
                setErrors((p) => ({ ...p, property_type_object_id: "" }));
                setForm((p) => ({ ...p, property_type_object_id: v }));
              }}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {(propertyTypes?.result || []).map((pt: any) => (
                  <SelectItem key={pt._id} value={pt._id}>
                    {pt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.property_type_object_id && (
              <FormError message={errors.property_type_object_id} />
            )}
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">Lease term</Label>
            <Select
              value={form.lease_term}
              onValueChange={(v) => setForm((p) => ({ ...p, lease_term: v }))}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue placeholder="12 months" />
              </SelectTrigger>
              <SelectContent>
                {LEASE_TERM_OPTIONS.map((term) => (
                  <SelectItem key={term} value={term}>
                    {term}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Budget from <span className="text-rose-500">*</span>
            </Label>
            <div className="mt-1.5 flex items-center h-11 rounded-xl border border-slate-300 overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#2B52BA]/20">
              <span className="pl-3.5 pr-1.5 text-sm text-slate-400 font-medium">$</span>
              <input
                type="number"
                min={0}
                value={form.start_price}
                onChange={(e) => {
                  setErrors((p) => ({ ...p, start_price: "" }));
                  setForm((p) => ({ ...p, start_price: e.target.value }));
                }}
                placeholder="Min per week"
                className="flex-1 h-full text-sm text-slate-800 focus:outline-none"
              />
              <span className="px-3 text-xs text-slate-400 border-l border-slate-200 h-full flex items-center bg-slate-50/70">
                AUD / week
              </span>
            </div>
            {errors.start_price && <FormError message={errors.start_price} />}
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Budget to <span className="text-rose-500">*</span>
            </Label>
            <div className="mt-1.5 flex items-center h-11 rounded-xl border border-slate-300 overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#2B52BA]/20">
              <span className="pl-3.5 pr-1.5 text-sm text-slate-400 font-medium">$</span>
              <input
                type="number"
                min={0}
                value={form.end_price}
                onChange={(e) => {
                  setErrors((p) => ({ ...p, end_price: "" }));
                  setForm((p) => ({ ...p, end_price: e.target.value }));
                }}
                placeholder="Max per week"
                className="flex-1 h-full text-sm text-slate-800 focus:outline-none"
              />
              <span className="px-3 text-xs text-slate-400 border-l border-slate-200 h-full flex items-center bg-slate-50/70">
                AUD / week
              </span>
            </div>
            {errors.end_price && <FormError message={errors.end_price} />}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Bedrooms <span className="text-rose-500">*</span>
            </Label>
            <Select
              value={form.bedrooms}
              onValueChange={(v) => {
                setErrors((p) => ({ ...p, bedrooms: "" }));
                setForm((p) => ({ ...p, bedrooms: v }));
              }}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {["0", "1", "2", "3", "4", "5", "6"].map((n) => (
                  <SelectItem key={n} value={n}>
                    {n === "0" ? "Studio" : n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.bedrooms && <FormError message={errors.bedrooms} />}
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">Bathrooms</Label>
            <Select
              value={form.bathrooms}
              onValueChange={(v) => setForm((p) => ({ ...p, bathrooms: v }))}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {["1", "2", "3", "4", "5"].map((n) => (
                  <SelectItem key={n} value={n}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">Parking spaces</Label>
            <Select
              value={form.garages}
              onValueChange={(v) => setForm((p) => ({ ...p, garages: v }))}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {["0", "1", "2", "3", "4"].map((n) => (
                  <SelectItem key={n} value={n}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs font-semibold text-slate-700">Adults</Label>
            <Select
              value={form.adults}
              onValueChange={(v) => setForm((p) => ({ ...p, adults: v }))}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["1", "2", "3", "4", "5", "6"].map((n) => (
                  <SelectItem key={n} value={n}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">Children</Label>
            <Select
              value={form.children}
              onValueChange={(v) => setForm((p) => ({ ...p, children: v }))}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["0", "1", "2", "3", "4", "5"].map((n) => (
                  <SelectItem key={n} value={n}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* 2. LOCATION */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#1E3A8A]">Location</h2>

        <div>
          <Label className="text-xs font-semibold text-slate-700">
            Preferred suburbs <span className="text-rose-500">*</span>
          </Label>
          <div className="mt-1.5">
            {mapsLoaded ? (
              <Autocomplete
                onLoad={(ac) => {
                  autocompleteRef.current = ac;
                }}
                onPlaceChanged={handlePlaceChanged}
                options={{
                  componentRestrictions: { country: "au" },
                  types: ["(regions)"],
                }}
              >
                <Input
                  value={suburbInput}
                  onChange={(e) => setSuburbInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && suburbInput.trim()) {
                      e.preventDefault();
                      addSuburb(suburbInput);
                    }
                  }}
                  placeholder="Search and add suburbs..."
                  className="h-11 rounded-xl border-slate-300"
                />
              </Autocomplete>
            ) : (
              <Input
                value={suburbInput}
                onChange={(e) => setSuburbInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && suburbInput.trim()) {
                    e.preventDefault();
                    addSuburb(suburbInput);
                  }
                }}
                placeholder="Search and add suburbs... (press Enter to add)"
                className="h-11 rounded-xl border-slate-300"
              />
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Australian suburbs only. Add as many as you like.
          </p>
          {errors.preferred_suburbs && <FormError message={errors.preferred_suburbs} />}

          {form.preferred_suburbs.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {form.preferred_suburbs.map((suburb) => (
                <span
                  key={suburb}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FA] text-[#1E3A8A] text-xs font-semibold"
                >
                  {suburb}
                  <button
                    type="button"
                    onClick={() => removeSuburb(suburb)}
                    className="hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <Label className="text-xs font-semibold text-slate-700">Search radius</Label>
          <Select
            value={String(form.search_radius_km)}
            onValueChange={(v) => setForm((p) => ({ ...p, search_radius_km: Number(v) }))}
          >
            <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RADIUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={String(opt.value)}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Live Google Map confirming preferred area */}
        <div className="rounded-xl overflow-hidden border border-slate-200 h-52 bg-slate-50">
          {mapsLoaded ? (
            <GoogleMap
              mapContainerStyle={{ width: "100%", height: "100%" }}
              center={mapCenter}
              zoom={mapZoom}
              onClick={(e) => {
                const lat = e.latLng?.lat();
                const lng = e.latLng?.lng();
                if (lat && lng) {
                  setMapCenter({ lat, lng });
                  setForm((p) => ({ ...p, latitude: String(lat), longitude: String(lng) }));
                }
              }}
              options={{
                streetViewControl: false,
                mapTypeControl: false,
                fullscreenControl: false,
              }}
            >
              {suburbPins.length > 0 ? (
                suburbPins.map((pin) => (
                  <MarkerF
                    key={pin.label}
                    position={{ lat: pin.lat, lng: pin.lng }}
                    title={pin.label}
                  />
                ))
              ) : (
                <MarkerF position={mapCenter} />
              )}
              <CircleF
                center={mapCenter}
                radius={form.search_radius_km * 1000}
                options={{
                  fillColor: "#2B52BA",
                  fillOpacity: 0.14,
                  strokeColor: "#2B52BA",
                  strokeOpacity: 0.6,
                  strokeWeight: 1.5,
                }}
              />
            </GoogleMap>
          ) : (
            <div className="w-full h-full flex items-center justify-center gap-2 text-xs text-slate-500">
              <MapPin className="w-4 h-4 text-[#2B52BA]" />
              Map: confirm your preferred area
            </div>
          )}
        </div>
      </section>

      {/* 3. MOVE-IN */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#1E3A8A]">Move-in</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Move in from <span className="text-rose-500">*</span>
            </Label>
            <Input
              type="date"
              value={form.move_in_from}
              onChange={(e) => {
                setErrors((p) => ({ ...p, move_in_from: "" }));
                setForm((p) => ({ ...p, move_in_from: e.target.value }));
              }}
              className="mt-1.5 h-11 rounded-xl border-slate-300"
            />
            <p className="text-[11px] text-slate-400 mt-1">Earliest date you can move in.</p>
            {errors.move_in_from && <FormError message={errors.move_in_from} />}
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">
              Move in by <span className="text-rose-500">*</span>
            </Label>
            <Input
              type="date"
              min={form.move_in_from || undefined}
              value={form.move_in_by}
              onChange={(e) => {
                setErrors((p) => ({ ...p, move_in_by: "" }));
                setForm((p) => ({ ...p, move_in_by: e.target.value }));
              }}
              className="mt-1.5 h-11 rounded-xl border-slate-300"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Latest date. Cannot be before the first date.
            </p>
            {errors.move_in_by && <FormError message={errors.move_in_by} />}
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">Flexibility</Label>
            <Select
              value={form.move_in_flexibility}
              onValueChange={(v) => setForm((p) => ({ ...p, move_in_flexibility: v }))}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FLEXIBILITY_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* 4. HOME NEEDS */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E3A8A]">Home needs</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose Essential only for things you cannot do without. Essential items filter out
            homes that do not have them.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label className="text-xs font-semibold text-slate-700">Pets</Label>
            <Select
              value={form.pets}
              onValueChange={(v) => setForm((p) => ({ ...p, pets: v }))}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PET_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">Smoking</Label>
            <Select
              value={form.smoking_preference}
              onValueChange={(v) => setForm((p) => ({ ...p, smoking_preference: v }))}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SMOKING_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">Furnishing</Label>
            <Select
              value={form.furnishing}
              onValueChange={(v) => setForm((p) => ({ ...p, furnishing: v }))}
            >
              <SelectTrigger className="mt-1.5 h-11 rounded-xl border-slate-300 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FURNISHING_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 pt-1">
          {HOME_NEED_ITEMS.map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-700">{item.label}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {NEED_LEVELS.map((lvl) => {
                  const active = form.home_needs[item.key] === lvl.value;
                  return (
                    <button
                      key={lvl.value}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          home_needs: { ...p.home_needs, [item.key]: lvl.value },
                        }))
                      }
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#2B52BA] text-white border-[#2B52BA]"
                          : "bg-white text-slate-600 border-slate-300 hover:border-slate-400"
                      }`}
                    >
                      {lvl.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. ACCESSIBILITY */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E3A8A]">Accessibility</h2>
          <p className="text-xs text-slate-500 mt-0.5">Optional.</p>
        </div>

        <label className="inline-flex items-center gap-3 cursor-pointer">
          <span className="text-xs font-semibold text-slate-800">
            I require a disability-friendly home
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={form.requires_disability_friendly_home}
            onClick={() =>
              setForm((p) => ({
                ...p,
                requires_disability_friendly_home: !p.requires_disability_friendly_home,
              }))
            }
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
              form.requires_disability_friendly_home ? "bg-emerald-500" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                form.requires_disability_friendly_home ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </label>

        {form.requires_disability_friendly_home && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              {ACCESSIBILITY_ITEMS.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-700">{item.label}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {NEED_LEVELS.map((lvl) => {
                      const active = form.accessibility_needs[item.key] === lvl.value;
                      return (
                        <button
                          key={lvl.value}
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              accessibility_needs: {
                                ...p.accessibility_needs,
                                [item.key]: lvl.value,
                              },
                            }))
                          }
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#2B52BA] text-white border-[#2B52BA]"
                              : "bg-white text-slate-600 border-slate-300 hover:border-slate-400"
                          }`}
                        >
                          {lvl.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[#EEF2FA] border border-[#DCE4F5] p-3.5 text-xs text-slate-600 leading-relaxed">
              We only ask about the home features you need. We never ask for a diagnosis. These
              choices are shown to landlords as requirements, with no name or photo, and you can
              remove them at any time in Settings.
            </div>

            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.share_accessibility_consent}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    share_accessibility_consent: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-[#2B52BA]"
              />
              I agree to share these accessibility needs as part of my brief.
            </label>
          </>
        )}
      </section>

      {/* 6. REVIEW AND PUBLISH */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#1E3A8A]">Review and publish</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#F4F7FC] border border-[#E2E8F5] p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-900 mb-2">Providers see first</div>
            <div className="flex justify-between gap-3">
              <span className="font-semibold text-slate-700">Name</span>
              <span className="text-slate-600 text-right">{renterAlias}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="font-semibold text-slate-700">Area</span>
              <span className="text-slate-600 text-right">
                {form.preferred_suburbs.length > 0
                  ? `${form.preferred_suburbs.join(", ")} (${form.search_radius_km} km)`
                  : "—"}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="font-semibold text-slate-700">Budget</span>
              <span className="text-slate-600 text-right">
                {form.start_price || form.end_price
                  ? `$${form.start_price || 0} to $${form.end_price || 0} / week`
                  : "—"}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="font-semibold text-slate-700">Move in</span>
              <span className="text-slate-600 text-right">
                {form.move_in_from || form.move_in_by
                  ? `${formatDisplayDate(form.move_in_from)} to ${formatDisplayDate(
                      form.move_in_by
                    )}`
                  : "—"}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="font-semibold text-slate-700">Household</span>
              <span className="text-slate-600 text-right">
                {form.adults} adult{Number(form.adults) === 1 ? "" : "s"}
                {Number(form.children) > 0 ? `, ${form.children} children` : ""}
                {form.pets && form.pets !== "No pets" ? `, ${form.pets.toLowerCase()}` : ""}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="font-semibold text-slate-700">Needs</span>
              <span className="text-slate-600 text-right">
                {summaryNeeds.length > 0 ? summaryNeeds.join(", ") : "None specified"}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#F4F7FC] border border-[#E2E8F5] p-4 space-y-2.5 text-xs">
            <div className="font-bold text-slate-900 mb-2">
              Stays private until you accept an invitation
            </div>
            <div className="flex justify-between gap-3">
              <span className="font-semibold text-slate-700">Hidden</span>
              <span className="text-slate-600 text-right">
                Full name, photo, gender, email, phone
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="font-semibold text-slate-700">Shared after accept</span>
              <span className="text-slate-600 text-right">Only the details you approve</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="font-semibold text-slate-700">Moderation</span>
              <span className="text-slate-600 text-right">
                Your brief is checked before it is shown
              </span>
            </div>
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.privacy_consent}
              onChange={(e) => {
                setErrors((p) => ({ ...p, privacy_consent: "" }));
                setForm((p) => ({ ...p, privacy_consent: e.target.checked }));
              }}
              className="h-4 w-4 rounded border-slate-300 text-[#2B52BA]"
            />
            I understand what providers can see and agree to the Privacy Policy.
          </label>
          {errors.privacy_consent && <FormError message={errors.privacy_consent} />}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-end gap-3 pb-2">
        <Button
          type="button"
          variant="outline"
          disabled={isBusy}
          onClick={handleSaveDraft}
          className="rounded-full border-[#2B52BA]/40 text-[#2B52BA] hover:bg-blue-50 font-semibold px-6 h-10 cursor-pointer"
        >
          Save as draft
        </Button>
        <Button
          type="button"
          disabled={isBusy}
          onClick={handlePublish}
          className="rounded-full bg-[#2B52BA] hover:bg-[#234399] text-white font-semibold px-7 h-10 cursor-pointer"
        >
          {isBusy ? "Saving..." : "Publish brief"}
        </Button>
      </div>
    </div>
  );
};

export default CreatePost;
