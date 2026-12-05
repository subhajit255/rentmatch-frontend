import React, { ChangeEvent, useMemo, useState } from "react";
import { GoogleMap, Marker } from "@react-google-maps/api";
import { MapPin } from "lucide-react";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Required } from "../../ui/miscellenious";
import { cn } from "../../lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../ui/select";
import { Textarea } from "../../ui/textarea";
import { useQuery } from "@tanstack/react-query";

import { getPropertyTypeList } from "../../../actions/propertyMaster";
import { getStates, SUBRUPS } from "../../../constants/property";
import { basicDetailsType } from "@/src/types/property";
import { Button } from "../../ui/button";
import LocationAutocomplete from "../../locationAutoComplete";
import { useGoogleMaps } from "../../../context/GoogleMapsProvider";
import GooglePlacesAutocomplete from "../../autoCompleteGoogle";

/* ----------------------- TYPES ----------------------- */

type PropertyType = {
  _id: string;
  name: string;
};

type PropertyBasicsProps = {
  basicDetails: basicDetailsType;
  setBasicDetails: React.Dispatch<
    React.SetStateAction<basicDetailsType>
  >;
  MasterValues: any
  errors: Record<string, string>;
  setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
};

/* ----------------------- COMPONENT ----------------------- */
const LIBRARIES: ("places")[] = ["places"];

const PropertyBasics: React.FC<PropertyBasicsProps> = ({
  basicDetails,
  setBasicDetails,
  MasterValues,
  errors,
  setErrors
}) => {
  // console.log(errors, "<---????????")
  const { isLoaded, loadError } = useGoogleMaps();
  const [addressLocked, setAddressLocked] = useState(false);

  const extractAddressParts = (place: google.maps.places.PlaceResult) => {
    const components = place.address_components || [];
    const getComp = (type: string, short = false) => {
      const found = components.find((c) => c.types.includes(type));
      return found ? (short ? found.short_name : found.long_name) : "";
    };
    const suburb =
      getComp("locality") ||
      getComp("sublocality_level_1") ||
      getComp("postal_town") ||
      "";
    const state = getComp("administrative_area_level_1") || "";
    const pincode = getComp("postal_code") || "";
    const country = getComp("country") || "";
    return { suburb, state, pincode, country };
  };

  const { data: propertyTypes, isLoading } = useQuery({
    queryKey: ["propertyType"],
    queryFn: () => getPropertyTypeList({}),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const suburbTypes = useMemo(() => {
    const suburbCategory = (MasterValues?.suburb_types ?? []).find(
      (cat: any) => cat?.type === "suburb_types"
    );

    return (
      suburbCategory?.data?.filter((item: any) => item.is_active !== false) ?? []
    );
  }, [MasterValues]);

  const states = useMemo(() => getStates(), []);

  /* ----------------------- HANDLERS ----------------------- */

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setBasicDetails((prev) => ({ ...prev, [name]: value }));
  };

  const toggleRentAvailability = () => {
    setBasicDetails((prev) => ({
      ...prev,
      is_available_for_rent: !prev.is_available_for_rent,
    }));
  };

  if (!isLoaded) {
    return <div className="py-10 text-center">Loading Google Maps...</div>;
  }

  if (loadError) {
    return (
      <div className="py-10 text-center text-red-600">
        Failed to load Google Maps. Please try again later.
      </div>
    );
  }

  /* ----------------------- UI ----------------------- */

  return (
    <div className="flex flex-col justify-between gap-2">
      <div className="flex flex-col gap-5">
        {/* Listing Headline + Property Name (internal) + Property Number */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 flex flex-col gap-2">
            <Label htmlFor="listing_headline" className="font-medium">
              Listing headline <Required />
            </Label>
            <Input
              id="listing_headline"
              name="listing_headline"
              className={errors.listing_headline ? "border-red-500" : ""}
              value={basicDetails.listing_headline || ""}
              onChange={(e) => {
                handleChange(e);
                setErrors((prev) => ({ ...prev, listing_headline: "" }));
              }}
              placeholder="e.g. Bright two-bedroom apartment near the train"
            />
            {errors.listing_headline && (
              <p className="text-xs text-red-500">{errors.listing_headline}</p>
            )}
          </div>

          <div className="md:col-span-4 flex flex-col gap-2">
            <Label htmlFor="property_name" className="font-medium">
              Property name (internal) <Required />
            </Label>
            <Input
              id="property_name"
              name="property_name"
              className={errors.property_name ? "border-red-500" : ""}
              value={basicDetails.property_name}
              onChange={(e) => {
                handleChange(e);
                setErrors((prev) => ({ ...prev, property_name: "" }));
              }}
              placeholder="Enter property name"
            />
            {errors.property_name && (
              <p className="text-xs text-red-500">{errors.property_name}</p>
            )}
          </div>

          <div className="md:col-span-3 flex flex-col gap-2">
            <Label className="font-medium">
              Property number <Required />
            </Label>
            <Input
              name="property_no"
              className={errors.property_no ? "border-red-500" : ""}
              value={basicDetails.property_no}
              onChange={(e) => {
                handleChange(e);
                setErrors((prev) => ({ ...prev, property_no: "" }));
              }}
              placeholder="Enter number"
            />
            {errors.property_no && (
              <p className="text-xs text-red-500">{errors.property_no}</p>
            )}
          </div>
        </div>

        {/* Property Type + Available for rent Toggle */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-6 flex flex-col gap-2">
            <Label className="font-medium">
              Property type <Required />
            </Label>
            <Select
              disabled={isLoading}
              value={basicDetails.property_type_id}
              onValueChange={(val) => {
                setBasicDetails((prev) => ({
                  ...prev,
                  property_type_id: val,
                }));
                setErrors((prev) => ({ ...prev, property_type_id: "" }));
              }}
            >
              <SelectTrigger className="h-11 rounded-md">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {propertyTypes?.result?.map((type: PropertyType) => (
                  <SelectItem key={type._id} value={type._id}>
                    {type.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.property_type_id && (
              <p className="text-xs text-red-500">{errors.property_type_id}</p>
            )}
          </div>

          <div className="md:col-span-6 flex items-center gap-3 pb-1.5">
            <Label className="font-medium">Available for rent</Label>
            <button
              type="button"
              role="switch"
              aria-checked={basicDetails.is_available_for_rent}
              onClick={toggleRentAvailability}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors",
                basicDetails.is_available_for_rent ? "bg-emerald-500" : "bg-slate-200"
              )}
            >
              <span
                className={cn(
                  "inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform",
                  basicDetails.is_available_for_rent ? "translate-x-5" : "translate-x-0.5"
                )}
              />
            </button>
          </div>
        </div>

        {/* Full Address */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label className="font-medium">
              Full address <Required />
            </Label>
            {addressLocked && (
              <button
                type="button"
                onClick={() => setAddressLocked(false)}
                className="text-xs font-medium text-primary hover:underline cursor-pointer"
              >
                Edit suburb/state/postcode manually
              </button>
            )}
          </div>
          <GooglePlacesAutocomplete
            value={basicDetails.full_address}
            placeholder="Search for an Australian address..."
            onChange={(val) => {
              setAddressLocked(false);
              setBasicDetails((p) => ({ ...p, full_address: val }));
              setErrors((p) => ({ ...p, full_address: "" }));
            }}
            onPlaceSelect={(place) => {
              const lat = place.geometry?.location?.lat();
              const lng = place.geometry?.location?.lng();
              const { suburb, state, pincode, country } = extractAddressParts(place);
              setBasicDetails((p) => ({
                ...p,
                subrup: suburb || p.subrup,
                state: state || p.state,
                pincode: pincode || p.pincode,
                country: country || p.country,
                ...(lat !== undefined && lng !== undefined
                  ? { latitude: String(lat), longitude: String(lng) }
                  : {}),
              }));
              setAddressLocked(Boolean(suburb || state || pincode));
            }}
            error={errors.full_address}
          />
          <p className="text-xs text-slate-500">
            Choose from the list. Suburb, state and postcode fill in and lock. A manual address goes to review.
          </p>
        </div>

        {/* Suburb, State, Postcode */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-2">
            <Label className="font-medium">Suburb</Label>
            <Input
              name="subrup"
              value={basicDetails.subrup}
              disabled={addressLocked}
              onChange={(e) => {
                handleChange(e);
                setErrors((prev) => ({ ...prev, subrup: "" }));
              }}
              placeholder="Fills from address"
              className={addressLocked ? "bg-slate-50 text-slate-600" : ""}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label className="font-medium">State</Label>
            <Input
              name="state"
              value={basicDetails.state}
              disabled={addressLocked}
              onChange={(e) => {
                handleChange(e);
                setErrors((prev) => ({ ...prev, state: "" }));
              }}
              placeholder="Fills from address"
              className={addressLocked ? "bg-slate-50 text-slate-600" : ""}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label className="font-medium">Postcode</Label>
            <Input
              name="pincode"
              value={basicDetails.pincode}
              disabled={addressLocked}
              onChange={(e) => {
                handleChange(e);
                setErrors((prev) => ({ ...prev, pincode: "" }));
              }}
              placeholder="Fills from address"
              className={addressLocked ? "bg-slate-50 text-slate-600" : ""}
            />
          </div>
        </div>

        {/* Interactive Map: drag the pin to confirm the entrance */}
        {(() => {
          const lat = parseFloat(basicDetails.latitude || "");
          const lng = parseFloat(basicDetails.longitude || "");
          const hasCoords = !isNaN(lat) && !isNaN(lng) && (lat !== 0 || lng !== 0);
          if (!hasCoords) {
            return (
              <div className="h-36 rounded-xl border border-slate-200 bg-[repeating-linear-gradient(-45deg,#f8fafc,#f8fafc_10px,#eef2ff_10px,#eef2ff_20px)] flex items-center justify-center text-xs text-slate-500 gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>Map: drag the pin to confirm the entrance</span>
              </div>
            );
          }
          return (
            <div className="space-y-1.5">
              <div className="h-44 rounded-xl overflow-hidden border border-slate-200">
                <GoogleMap
                  mapContainerStyle={{ width: "100%", height: "100%" }}
                  center={{ lat, lng }}
                  zoom={15}
                  options={{ streetViewControl: false, mapTypeControl: false }}
                >
                  <Marker
                    position={{ lat, lng }}
                    draggable
                    onDragEnd={(e) => {
                      const nextLat = e.latLng?.lat();
                      const nextLng = e.latLng?.lng();
                      if (nextLat !== undefined && nextLng !== undefined) {
                        setBasicDetails((prev) => ({
                          ...prev,
                          latitude: String(nextLat),
                          longitude: String(nextLng),
                        }));
                      }
                    }}
                  />
                </GoogleMap>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-primary" />
                Drag the pin to confirm the exact property entrance.
              </p>
            </div>
          );
        })()}

        {/* Who can see the full address? */}
        <div className="flex flex-col gap-2 pt-1">
          <Label className="text-sm font-medium text-slate-800">
            Who can see the full address?
          </Label>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-700">
              <input
                type="radio"
                name="address_visibility"
                value="SUBURB_ONLY"
                checked={(basicDetails.address_visibility || "SUBURB_ONLY") === "SUBURB_ONLY"}
                onChange={() =>
                  setBasicDetails((prev) => ({ ...prev, address_visibility: "SUBURB_ONLY" }))
                }
                className="h-4 w-4 accent-primary cursor-pointer"
              />
              <span>Suburb only until a connection is accepted</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-700">
              <input
                type="radio"
                name="address_visibility"
                value="FULL_ADDRESS"
                checked={basicDetails.address_visibility === "FULL_ADDRESS"}
                onChange={() =>
                  setBasicDetails((prev) => ({ ...prev, address_visibility: "FULL_ADDRESS" }))
                }
                className="h-4 w-4 accent-primary cursor-pointer"
              />
              <span>Full address on public listing</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyBasics;
