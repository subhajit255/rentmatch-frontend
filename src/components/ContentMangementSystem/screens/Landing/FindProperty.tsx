import React, {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
} from "react";
import {
  Search,
  Heart,
  ChevronDown,
  SlidersHorizontal,
  X,
  Check,
  Home,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getAllPropertyCMS } from "../../../../actions/property";
import { getPropertyTypeList } from "../../../../actions/propertyMaster";
import { PropertyResult, InteriorState } from "../../../../types/property";
import { GoogleMap, MarkerF, InfoWindowF } from "@react-google-maps/api";
import { useGoogleMaps } from "../../../../context/GoogleMapsProvider";

/* ─────────────────────────────────────────────
   TYPES
───────────────────────────────────────────── */
type SortKey = "match" | "low" | "high";
type ViewKey = "list" | "map";

interface Property {
  id: string;
  title: string;
  location: string;
  price: number;
  match: number;
  beds: number;
  baths: number;
  cars: number;
  type: string;
  pets: boolean;
  petsPolicy?: string;
  tags: string[];
  img: string;
  lat?: number; // from backend basic.latitude
  lng?: number; // from backend basic.longitude
  available_from?: string;
  interior?: Record<string, string[]>;
  outdoor?: {
    features?: string[];
    outdoor_entering_area?: string[];
    outdoor_entertaining?: string[];
    balcony?: boolean;
  };
  accessibility?: {
    is_disability_friendly?: boolean;
    features?: string[];
    narrowest_doorway_mm?: string;
    confirmation_method?: string;
  };
  amenities?: string[];
}

/* ── Map a raw API record to our display shape ── */
const mapApiProperty = (raw: PropertyResult): Property => {
  const basic = raw.property_details?.basic;
  const rent = raw.property_details?.rent_details as any;
  const features = raw.property_details?.features as any;
  const additional = raw.property_details?.additional_information as any;
  const documents = raw.property_details?.documents as any;

  /* Pick featured image → first image → placeholder */
  const images: any[] = documents?.images ?? [];
  const featuredImg =
    images.find((i: any) => i.is_featured)?.url ??
    images[0]?.url ??
    "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=900&q=80";

  /* Build a small tag list */
  const tags: string[] = [];
  if (additional?.pets === "ALLOWED") tags.push("Pet friendly");
  if (rent?.available_from) {
    const availDate = new Date(rent.available_from);
    const now = new Date();
    if (availDate <= now) tags.push("Available now");
    else
      tags.push(
        `Available ${availDate.toLocaleDateString("en-AU", { day: "numeric", month: "short" })}`,
      );
  }
  if (rent?.rent_details_lease_terms)
    tags.push(`${rent.rent_details_lease_terms}-month lease`);

  return {
    id: raw._id,
    title: (basic as any)?.listing_headline || basic?.property_name || "Rental Property",
    location:
      (basic as any)?.address_visibility === "SUBURB_ONLY"
        ? [basic?.subrup, basic?.state, basic?.pincode].filter(Boolean).join(", ") || "Australia"
        : [basic?.subrup, basic?.state].filter(Boolean).join(", ") ||
          basic?.full_address ||
          "Australia",
    price: Number(rent?.weekly_rent_price) || 0,
    match: 0,
    beds: Number(features?.no_of_bedrooms) || 0,
    baths: Number(features?.no_of_bathrooms) || 0,
    cars: Number(features?.parking || features?.no_of_garage) || 0,
    // explore API only populates property_type_id with name/description (no slug)
    type: (basic?.property_type_id as any)?.name?.toLowerCase() ?? "house",
    pets: additional?.pets === "ALLOWED",
    petsPolicy: additional?.pets ? String(additional.pets).toUpperCase() : undefined,
    tags,
    img: featuredImg,
    lat: basic?.latitude ? Number(basic.latitude) : undefined,
    lng: basic?.longitude ? Number(basic.longitude) : undefined,
    available_from: rent?.available_from,
    interior: (raw.property_details as any)?.interior || {},
    outdoor: (raw.property_details as any)?.outdoor || {},
    accessibility: (raw.property_details as any)?.accessibility || {},
    amenities: Array.isArray((raw.property_details as any)?.amenities_features)
      ? (raw.property_details as any).amenities_features
      : [],
  };
};

const TAG_COLORS = [
  { bg: "#e4f5e8", color: "#326b43" },
  { bg: "#f1f6d9", color: "#66762e" },
  { bg: "#e7f0fc", color: "#2a5e9f" },
];

/* ─────────────────────────────────────────────
   SHARED TOKENS
───────────────────────────────────────────── */
const GREEN = "#075d51";
const BLUE = "#1761d7";
const INK = "#102a2a";
const MUTED = "#647472";
const LINE = "#dbe5e2";
const PAPER = "#f7faf8";
const SHADOW = "0 14px 36px rgba(16,42,42,.08)";

const wrap: React.CSSProperties = {
  width: "min(1440px, calc(100% - 48px))",
  margin: "0 auto",
};

/* ─────────────────────────────────────────────
   SKELETON CARD
───────────────────────────────────────────── */
const SkeletonCard = () => (
  <article
    style={{
      background: "#fff",
      border: `1px solid ${LINE}`,
      borderRadius: 17,
      overflow: "hidden",
    }}
  >
    <div
      style={{
        height: 225,
        background:
          "linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",
        backgroundSize: "200% 100%",
        animation: "sk-shimmer 1.5s infinite",
      }}
    />
    <div style={{ padding: 18 }}>
      {[80, 55, 100].map((w, i) => (
        <div
          key={i}
          style={{
            height: 14,
            borderRadius: 7,
            background: "#f0f0f0",
            width: `${w}%`,
            marginBottom: 12,
          }}
        />
      ))}
    </div>
    <style>{`@keyframes sk-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
  </article>
);

const ACCESSIBILITY_OPTIONS = [
  "Step-free entry",
  "Wide doorways",
  "Accessible bathroom",
  "Roll-in shower",
  "Lift access",
  "Accessible parking",
  "Handrails",
  "Level thresholds",
];

const PROPERTY_TYPE_OPTIONS = [
  "House",
  "Townhouse",
  "Apartment & Unit",
  "Villa",
];

const OUTDOOR_OPTIONS: Record<string, string[]> = {
  outdoor_features: [
    "Balcony",
    "Terrace",
    "Patio",
    "Deck",
    "Private Garden",
    "Shared Garden",
    "Rooftop Access",
    "Garage",
    "Carport",
    "Driveway",
    "Shed/Storage",
    "Swimming Pool",
    "Courtyard",
    "Back yard",
    "Fully Fenced Yard",
    "Front yard",
    "Garden",
    "Terrace / Rooftop",
  ],
  outdoor_entertaining_area: [
    "BBQ Area",
    "Pergola",
    "Gazebo",
    "Fire Pit",
    "Outdoor Kitchen",
    "Dining Area",
    "Lounge Seating",
    "Kids Play Area",
    "Outdoor Lighting",
    "Covered Alfresco Area",
    "Fire Pit Area",
  ],
};

const POPULAR_OUTDOOR_PREVIEW = [
  "Balcony",
  "Garage",
  "Swimming Pool",
  "Fully Fenced Yard",
  "Deck",
  "Courtyard",
  "BBQ Area",
  "Shed/Storage",
];

const INTERIOR_OPTIONS: Record<keyof InteriorState, string[]> = {
  living_spaces: [
    "Open Plan Living",
    "Separate Living Room",
    "Separate Dining Room",
    "Tiled Living Areas",
    "Carpeted Living Areas",
    "Timber / Floorboards",
    "High Ceilings",
    "Natural Light / Bright Interior",
  ],
  climate_and_comfort: [
    "Air Conditioning (Split System)",
    "Ducted Air Conditioning",
    "Heating",
    "Ceiling Fans",
    "Double Glazed Windows",
    "Insulated Walls / Ceiling",
  ],
  kitchen_features: [
    "Modern Kitchen",
    "Stone Benchtops",
    "Gas Cooktop",
    "Electric Cooktop",
    "Oven",
    "Dishwasher",
    "Island Bench",
    "Walk-in Pantry",
    "Soft-Close Cabinets",
  ],
  bedroom_features: [
    "Built-in Wardrobes",
    "Walk-in Wardrobe",
    "Ensuite Bathroom",
    "Blackout Blinds / Curtains",
    "Carpeted Bedrooms",
    "Air Conditioning in Bedroom",
    "Ceiling Fan in Bedroom",
  ],
  bathroom_features: [
    "Bathtub",
    "Shower (Separate)",
    "Combined Bath & Shower",
    "Ensuite",
    "Double Vanity",
    "Modern Bathroom",
    "Good Water Pressure",
  ],
  laundry: [
    "Internal Laundry",
    "Laundry Room",
    "Laundry in Garage",
    "Dryer Included",
    "Washing Machine Included",
    "Laundry Storage",
  ],
  storage: [
    "Linen Closet",
    "Built-in Storage",
    "Under-Stair Storage",
    "Storage Room",
  ],
  security_and_access: [
    "Security Screens",
    "Keyless Entry",
    "Smart Lock",
    "Video Intercom",
  ],
  finishes_and_extras: [
    "Freshly Painted",
    "Recently Renovated",
    "New Carpet",
    "Timber Flooring",
    "Blinds Installed",
    "Curtains Installed",
    "LED Lighting",
  ],
  tech_and_connectivity: [
    "NBN Connected",
    "Fibre to the Premises (FTTP)",
    "Good Mobile Reception",
    "Smart Home Features",
  ],
};

const POPULAR_INDOOR_PREVIEW = [
  "Ensuite Bathroom",
  "Dishwasher",
  "Built-in Wardrobes",
  "Open Plan Living",
];

const formatCategoryLabel = (key: string) =>
  key
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

const FilterCheckbox = ({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) => (
  <label
    onClick={(e) => {
      e.preventDefault();
      onChange();
    }}
    className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer select-none group"
  >
    <span
      role="checkbox"
      aria-checked={checked}
      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
        checked
          ? "bg-slate-800 border-slate-800 text-white"
          : "border-slate-300 bg-white group-hover:border-slate-400"
      }`}
    >
      {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
    </span>
    <span className={checked ? "text-slate-900 font-medium" : ""}>{label}</span>
  </label>
);

const PASTEL_BG = [
  "bg-[#EBF1FA]",
  "bg-[#F9EFE6]",
  "bg-[#EAEBF9]",
  "bg-[#EAF3ED]",
  "bg-[#FCF6DC]",
  "bg-[#F7ECF4]",
];

/* ─────────────────────────────────────────────
   PROPERTY CARD
───────────────────────────────────────────── */
const PropertyCard = ({ p }: { p: Property }) => {
  const [saved, setSaved] = useState(false);
  const availTag = p.tags.find((t) => t.toLowerCase().includes("available"));
  const otherTags = p.tags.filter(
    (t) => !t.toLowerCase().includes("available"),
  );

  return (
    <article className="bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 flex flex-col justify-between group">
      {/* Visual / Image Container */}
      <div className="h-48 w-full relative overflow-hidden bg-slate-50 flex items-center justify-center">
        {p.img && !p.img.includes("placeholder") ? (
          <img
            src={p.img}
            alt={p.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
              (e.target as HTMLElement).style.display = "none";
            }}
          />
        ) : (
          <div
            className={`w-full h-full flex items-center justify-center ${
              PASTEL_BG[Math.abs(p.id.charCodeAt(0) || 0) % PASTEL_BG.length]
            }`}
          >
            <svg
              className="w-14 h-14 text-gray-400/50 stroke-[1.2]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
            >
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
        )}

        {/* Availability tag */}
        {availTag && (
          <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-emerald-800 text-[11px] font-bold px-3 py-1 rounded-full shadow-sm z-10">
            {availTag}
          </span>
        )}

        {/* Save button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSaved(!saved);
          }}
          aria-label={`Save ${p.title}`}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 backdrop-blur-sm flex items-center justify-center text-gray-400 hover:text-red-500 shadow-sm transition-colors z-10"
        >
          <Heart
            className={`w-4 h-4 ${saved ? "fill-red-500 text-red-500" : ""}`}
          />
        </button>
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Price */}
          <div className="flex items-baseline gap-1.5 mb-1.5">
            <span className="text-xl font-extrabold text-[#1E3A8A] tracking-tight">
              ${p.price.toLocaleString()}
            </span>
            <span className="text-xs text-gray-500 font-normal">per week</span>
          </div>

          {/* Title */}
          <h3 className="font-bold text-base text-gray-900 leading-snug line-clamp-1 mb-1">
            {p.title}
          </h3>

          {/* Location */}
          <p className="text-xs text-gray-500 mb-2 truncate">{p.location}</p>

          {/* Specs */}
          <div className="text-xs text-gray-600 font-medium mb-3 flex items-center gap-1.5">
            <span>{p.beds} bed</span>
            <span>·</span>
            <span>{p.baths} bath</span>
            {p.cars > 0 && (
              <>
                <span>·</span>
                <span>{p.cars} car</span>
              </>
            )}
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-50">
          {otherTags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-[11px] font-medium bg-[#E8F8EE] text-[#15803D] px-2.5 py-0.5 rounded-md"
            >
              {tag}
            </span>
          ))}
          {p.pets &&
            !otherTags.some((t) => t.toLowerCase().includes("pet")) && (
              <span className="text-[11px] font-medium bg-[#E8F8EE] text-[#15803D] px-2.5 py-0.5 rounded-md">
                Pets considered
              </span>
            )}
        </div>
      </div>
    </article>
  );
};

/* ─────────────────────────────────────────────
   GOOGLE MAP VIEW
───────────────────────────────────────────── */
const GOOGLE_MAP_KEY = process.env.REACT_APP_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

/* Default center: Australia */
const AUS_CENTER = { lat: -25.2744, lng: 133.7751 };

const MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#f5f5f0" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#4a5568" }] },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#bde0f4" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#ffffff" }],
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#dde5e2" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#d4edda" }],
  },
];

const MapView = ({ properties }: { properties: Property[] }) => {
  /* Reuse the single SDK load from the app-root GoogleMapsProvider
     (avoids the "Loader must not be called again" conflict) */
  const { isLoaded, loadError } = useGoogleMaps();

  const [activePin, setActivePin] = useState<string | null>(null);

  /* Properties that have coordinates from the backend */
  const pinned = useMemo(
    () => properties.filter((p) => p.lat && p.lng),
    [properties],
  );

  /* Compute map center: average of pinned coords, or AUS default */
  const center = useMemo(() => {
    if (pinned.length === 0) return AUS_CENTER;
    const avgLat = pinned.reduce((s, p) => s + p.lat!, 0) / pinned.length;
    const avgLng = pinned.reduce((s, p) => s + p.lng!, 0) / pinned.length;
    return { lat: avgLat, lng: avgLng };
  }, [pinned]);

  const containerStyle: React.CSSProperties = {
    minHeight: 590,
    border: `1px solid ${LINE}`,
    borderRadius: 18,
    overflow: "hidden",
    position: "relative",
  };

  /* ── Not loaded yet (a load error / missing key falls through to the error state below) ── */
  if (!isLoaded && !loadError && GOOGLE_MAP_KEY) {
    return (
      <div
        style={{
          ...containerStyle,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(25deg,#e6efe9,#f5f0df 42%,#dce8ee)",
        }}
      >
        <div style={{ textAlign: "center", color: MUTED }}>
          <div
            style={{
              width: 44,
              height: 44,
              border: `3px solid ${LINE}`,
              borderTopColor: GREEN,
              borderRadius: "50%",
              animation: "spin 0.9s linear infinite",
              margin: "0 auto 12px",
            }}
          />
          Loading map…
        </div>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  /* ── API key missing or load error ── */
  if (loadError || !GOOGLE_MAP_KEY) {
    return (
      <div
        style={{
          ...containerStyle,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#fff4f4",
          flexDirection: "column",
          gap: 8,
          color: "#8b2020",
        }}
      >
        <span style={{ fontSize: 28 }}>⚠️</span>
        <strong>Map could not load</strong>
        <p style={{ fontSize: 13, color: MUTED, margin: 0 }}>
          {loadError?.message ??
            "REACT_APP_PUBLIC_GOOGLE_MAPS_API_KEY is not set."}
        </p>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <GoogleMap
        mapContainerStyle={{ width: "100%", height: "100%", minHeight: 590 }}
        center={center}
        zoom={pinned.length > 0 ? 11 : 5}
        options={{
          styles: MAP_STYLES,
          disableDefaultUI: false,
          zoomControl: true,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: true,
        }}
      >
        {pinned.map((prop) => (
          <MarkerF
            key={prop.id}
            position={{ lat: prop.lat!, lng: prop.lng! }}
            onClick={() => setActivePin(prop.id)}
            icon={{
              path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z",
              fillColor: BLUE,
              fillOpacity: 1,
              strokeColor: "white",
              strokeWeight: 2,
              scale: 1.8,
              anchor: new window.google.maps.Point(12, 22),
            }}
          >
            {activePin === prop.id && (
              <InfoWindowF
                position={{ lat: prop.lat!, lng: prop.lng! }}
                onCloseClick={() => setActivePin(null)}
              >
                <div
                  style={{
                    fontFamily: '"DM Sans", system-ui, sans-serif',
                    minWidth: 190,
                    maxWidth: 240,
                  }}
                >
                  {/* Thumbnail */}
                  {prop.img && (
                    <img
                      src={prop.img}
                      alt={prop.title}
                      style={{
                        width: "100%",
                        height: 100,
                        objectFit: "cover",
                        borderRadius: 6,
                        marginBottom: 8,
                        display: "block",
                      }}
                    />
                  )}
                  <strong
                    style={{
                      fontSize: 13,
                      color: INK,
                      display: "block",
                      marginBottom: 4,
                      lineHeight: 1.3,
                    }}
                  >
                    {prop.title}
                  </strong>
                  <span
                    style={{
                      fontSize: 11,
                      color: MUTED,
                      display: "block",
                      marginBottom: 6,
                    }}
                  >
                    ⦿ {prop.location}
                  </span>
                  <span
                    style={{
                      display: "inline-block",
                      background: BLUE,
                      color: "white",
                      borderRadius: 6,
                      padding: "4px 9px",
                      fontWeight: 700,
                      fontSize: 13,
                    }}
                  >
                    ${prop.price.toLocaleString()}/wk
                  </span>
                  <div style={{ marginTop: 6, fontSize: 11, color: "#455553" }}>
                    {prop.beds} bed &nbsp;&bull;&nbsp; {prop.baths} bath
                    {prop.cars > 0 && <> &nbsp;&bull;&nbsp; {prop.cars} car</>}
                  </div>
                </div>
              </InfoWindowF>
            )}
          </MarkerF>
        ))}
      </GoogleMap>

      {/* Bottom info strip */}
      <div
        style={{
          position: "absolute",
          bottom: 18,
          left: 18,
          background: "white",
          padding: "10px 14px",
          borderRadius: 10,
          boxShadow: SHADOW,
          fontSize: 13,
          color: MUTED,
          zIndex: 1,
          pointerEvents: "none",
        }}
      >
        {pinned.length > 0
          ? `${pinned.length} of ${properties.length} properties on map`
          : "No coordinates available for current results"}
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */
const FindProperty = () => {
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [selectedPropertyTypes, setSelectedPropertyTypes] = useState<string[]>(
    [],
  );
  const [minRentInput, setMinRentInput] = useState("");
  const [maxRentInput, setMaxRentInput] = useState("");
  const [minBeds, setMinBeds] = useState<number>(0);
  const [maxBeds, setMaxBeds] = useState<number>(0);
  const [minBaths, setMinBaths] = useState<number>(0);
  const [minCarSpaces, setMinCarSpaces] = useState<number>(0);
  const [moveInDate, setMoveInDate] = useState("");
  const [petsPolicy, setPetsPolicy] = useState<string>("");
  const [disabilityFriendlyOnly, setDisabilityFriendlyOnly] = useState<boolean>(false);
  const [propertyTypeOptions, setPropertyTypeOptions] = useState<string[]>(PROPERTY_TYPE_OPTIONS);
  const [selectedAccessibility, setSelectedAccessibility] = useState<string[]>(
    [],
  );
  const [selectedOutdoor, setSelectedOutdoor] = useState<string[]>([]);
  const [selectedInterior, setSelectedInterior] = useState<string[]>([]);
  const [filtersModalOpen, setFiltersModalOpen] = useState(false);
  const [showMoreOutdoor, setShowMoreOutdoor] = useState(false);
  const [showMoreIndoor, setShowMoreIndoor] = useState(false);
  const [sort, setSort] = useState<SortKey>("match");
  const [view, setView] = useState<ViewKey>("list");

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const LIMIT = 12;
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const hasClientSideFilters =
    selectedPropertyTypes.length > 0 ||
    maxBeds > 0 ||
    Boolean(moveInDate) ||
    Boolean(petsPolicy) ||
    disabilityFriendlyOnly ||
    selectedAccessibility.length > 0 ||
    selectedOutdoor.length > 0 ||
    selectedInterior.length > 0;

  useEffect(() => {
    getPropertyTypeList({})
      .then((res) => {
        const names: string[] = (res?.result || [])
          .filter((t: any) => t?.is_active !== false && t?.name)
          .map((t: any) => String(t.name).trim());
        if (names.length > 0) {
          setPropertyTypeOptions(Array.from(new Set(names)));
        }
      })
      .catch(() => {});
  }, []);

  const fetchProperties = useCallback(
    async (pg: number = 1) => {
      setLoading(true);
      setError(null);
      try {
        const fetchLimit = hasClientSideFilters ? 100 : LIMIT;
        const params: Record<string, any> = { page: pg, limit: fetchLimit };

        if (search.trim()) params.search = search.trim();
        if (minRentInput.trim() && Number(minRentInput) > 0) {
          params.start_price = String(Number(minRentInput));
        }
        if (maxRentInput.trim() && Number(maxRentInput) > 0) {
          params.end_price = String(Number(maxRentInput));
        }

        if (minBeds > 0) params.bedrooms = String(minBeds);
        if (minBaths > 0) params.bathrooms = String(minBaths);
        if (minCarSpaces > 0) params.garages = String(minCarSpaces);
        if (selectedOutdoor.length > 0) {
          params.outdoor_features = selectedOutdoor.join(",");
        }
        if (selectedInterior.length > 0) {
          params.interior_features = selectedInterior.join(",");
        }
        if (selectedAccessibility.length > 0) {
          params.accessibility = selectedAccessibility.join(",");
        }
        if (petsPolicy) {
          params.pets_allowed = petsPolicy;
        }
        if (disabilityFriendlyOnly) {
          params.disability_friendly = "true";
        }

        if (sort === "low") params.sort_by_price = "LTH";
        else if (sort === "high") params.sort_by_price = "HTL";

        const res = await getAllPropertyCMS(params);
        const raw: PropertyResult[] =
          res?.data ?? res?.result ?? res?.properties ?? [];
        const totalCount: number =
          res?.pagination?.total_records ??
          res?.total ??
          res?.totalCount ??
          raw.length;
        setProperties(raw.map(mapApiProperty));
        setTotal(totalCount);
        setPage(pg);
      } catch (err: any) {
        setError(
          err?.response?.data?.message ??
            err?.message ??
            "Failed to load properties. Please try again.",
        );
        setProperties([]);
      } finally {
        setLoading(false);
      }
    },
    [
      search,
      minRentInput,
      maxRentInput,
      minBeds,
      minBaths,
      minCarSpaces,
      selectedOutdoor,
      selectedInterior,
      selectedAccessibility,
      petsPolicy,
      disabilityFriendlyOnly,
      sort,
      hasClientSideFilters,
    ],
  );

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => fetchProperties(1), 350);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [fetchProperties]);

  const visible = useMemo(() => {
    const minRentNum = minRentInput.trim() ? Number(minRentInput) : 0;
    const maxRentNum = maxRentInput.trim() ? Number(maxRentInput) : 0;

    let list = properties.filter((p) => {
      const matchType =
        selectedPropertyTypes.length === 0 ||
        selectedPropertyTypes.some((t) => {
          const lower = t.toLowerCase();
          if (lower.includes("apartment")) {
            return p.type.includes("apartment") || p.type.includes("unit");
          }
          return p.type.includes(lower);
        });

      const matchMinBeds = minBeds === 0 || p.beds >= minBeds;
      const matchMaxBeds = maxBeds === 0 || p.beds <= maxBeds;
      const matchBaths = minBaths === 0 || p.baths >= minBaths;
      const matchCars = minCarSpaces === 0 || p.cars >= minCarSpaces;

      const matchMinRent =
        !minRentNum || minRentNum <= 0 || p.price >= minRentNum;
      const matchMaxRent =
        !maxRentNum || maxRentNum <= 0 || p.price <= maxRentNum;

      const matchDate =
        !moveInDate ||
        !p.available_from ||
        new Date(p.available_from) <= new Date(moveInDate);

      const matchPets =
        !petsPolicy || p.petsPolicy === petsPolicy;

      const matchDisabilityFriendly =
        !disabilityFriendlyOnly || Boolean(p.accessibility?.is_disability_friendly);

      const matchAccessibility =
        selectedAccessibility.length === 0 ||
        selectedAccessibility.some(
          (acc) =>
            p.accessibility?.features?.some((f) =>
              String(f).toLowerCase().includes(acc.toLowerCase()),
            ) ||
            p.tags?.some((t) => t.toLowerCase().includes(acc.toLowerCase())) ||
            p.amenities?.some((a) =>
              a.toLowerCase().includes(acc.toLowerCase()),
            ),
        );

      const allOutdoorValues = [
        ...(p.outdoor?.features || []),
        ...(p.outdoor?.outdoor_entering_area || []),
        ...(p.outdoor?.outdoor_entertaining || []),
        ...(p.outdoor?.balcony ? ["balcony"] : []),
        ...(p.cars > 0 ? ["garage", "undercover parking"] : []),
        ...(p.amenities || []),
      ].map((v) => String(v).toLowerCase());

      const matchOutdoor =
        selectedOutdoor.length === 0 ||
        selectedOutdoor.every((opt) =>
          allOutdoorValues.some((v) => v.includes(opt.toLowerCase())),
        );

      const allInteriorValues = [
        ...Object.values(p.interior || {}).flat(),
        ...(p.amenities || []),
      ].map((v) => String(v).toLowerCase());

      const matchInterior =
        selectedInterior.length === 0 ||
        selectedInterior.every((opt) =>
          allInteriorValues.some((v) => v.includes(opt.toLowerCase())),
        );

      return (
        matchType &&
        matchMinBeds &&
        matchMaxBeds &&
        matchBaths &&
        matchCars &&
        matchMinRent &&
        matchMaxRent &&
        matchDate &&
        matchPets &&
        matchDisabilityFriendly &&
        matchAccessibility &&
        matchOutdoor &&
        matchInterior
      );
    });

    if (sort === "low") list = [...list].sort((a, b) => a.price - b.price);
    else if (sort === "high")
      list = [...list].sort((a, b) => b.price - a.price);

    return list;
  }, [
    properties,
    selectedPropertyTypes,
    minRentInput,
    maxRentInput,
    minBeds,
    maxBeds,
    minBaths,
    minCarSpaces,
    moveInDate,
    selectedAccessibility,
    petsPolicy,
    disabilityFriendlyOnly,
    selectedOutdoor,
    selectedInterior,
    sort,
  ]);

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    selectedPropertyTypes.length +
    (minRentInput.trim() && Number(minRentInput) > 0 ? 1 : 0) +
    (maxRentInput.trim() && Number(maxRentInput) > 0 ? 1 : 0) +
    (minBeds > 0 ? 1 : 0) +
    (maxBeds > 0 ? 1 : 0) +
    (minBaths > 0 ? 1 : 0) +
    (minCarSpaces > 0 ? 1 : 0) +
    (moveInDate ? 1 : 0) +
    (petsPolicy ? 1 : 0) +
    (disabilityFriendlyOnly ? 1 : 0) +
    selectedAccessibility.length +
    selectedOutdoor.length +
    selectedInterior.length;

  const clearAll = () => {
    setSearch("");
    setSearchInput("");
    setSelectedPropertyTypes([]);
    setMinRentInput("");
    setMaxRentInput("");
    setMinBeds(0);
    setMaxBeds(0);
    setMinBaths(0);
    setMinCarSpaces(0);
    setMoveInDate("");
    setPetsPolicy("");
    setDisabilityFriendlyOnly(false);
    setSelectedAccessibility([]);
    setSelectedOutdoor([]);
    setSelectedInterior([]);
    setSort("match");
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <main
      className="min-h-screen bg-[#F8FAFC]"
      style={{
        fontFamily: '"DM Sans", system-ui, sans-serif',
        color: "#0F172A",
        margin: 0,
        lineHeight: 1.5,
      }}
    >
      <section className="pt-10 pb-6 px-4 sm:px-6 lg:px-8 max-w-[1240px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1E3A8A] tracking-tight">
            Browse rentals
          </h1>

          <div className="flex items-center gap-3">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setFiltersModalOpen(true)}
              className={`h-11 px-5 rounded-full border font-semibold text-sm transition-all inline-flex items-center gap-2 shadow-2xs cursor-pointer ${
                activeFilterCount > 0
                  ? "border-[#1E3A8A] bg-[#EBF3FE] text-[#1E3A8A]"
                  : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>
                Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </span>
            </button>
          </div>
        </div>

        {/* ── Match Percentage Blue Banner ── */}
        <div className="bg-[#EFF6FF] border border-[#BFDBFE]/70 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <p className="text-xs sm:text-sm text-[#1E40AF] font-medium leading-relaxed">
            See how well each home matches you. Match percentages appear after
            you sign in and publish a rental brief.
          </p>
          <a
            href="/login"
            className="shrink-0 px-6 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#1e3a8a] text-white text-xs sm:text-sm font-bold shadow-sm transition"
          >
            Sign in
          </a>
        </div>

        {/* ── Results Top Bar ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {loading ? (
              "Finding rentals..."
            ) : (
              <>
                {visible.length} {visible.length === 1 ? "rental" : "rentals"}
                {search.trim() ? ` in ${search}` : ""}
              </>
            )}
          </h2>

          <div className="flex items-center gap-3">
            {/* List / Map toggle */}
            <div className="flex bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setView("list")}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                  view === "list"
                    ? "bg-slate-100 text-slate-900"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                List
              </button>
              <button
                type="button"
                onClick={() => setView("map")}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                  view === "map"
                    ? "bg-slate-100 text-slate-900"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Map
              </button>
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="h-10 pl-3 pr-8 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white appearance-none cursor-pointer focus:outline-none focus:border-emerald-600 shadow-sm"
              >
                <option value="match">Sort: Newest</option>
                <option value="low">Sort: Rent (low to high)</option>
                <option value="high">Sort: Rent (high to low)</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* ── Cards Grid ── */}
        {view === "list" ? (
          <>
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm mb-6 flex items-center justify-between">
                <span>{error}</span>
                <button
                  onClick={() => fetchProperties(page)}
                  className="px-3 py-1 bg-white border border-red-300 rounded-lg text-xs font-semibold"
                >
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : visible.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {visible.map((p) => (
                  <PropertyCard key={p.id} p={p} />
                ))}
              </div>
            ) : !error ? (
              <div className="bg-white rounded-2xl border border-slate-200 px-6 py-14 text-center">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
                  <Home className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 mb-1">
                  No rentals match your current filter
                </h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
                  Adjust your suburb, budget, or feature selections to see
                  available rental properties.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFiltersModalOpen(true)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
                  >
                    Edit filter
                  </button>
                  <button
                    type="button"
                    onClick={clearAll}
                    className="px-4 py-2 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#1E3A8A]/90 transition cursor-pointer"
                  >
                    Reset filter
                  </button>
                </div>
              </div>
            ) : null}

            {/* Circular Pagination */}
            {!loading && totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-12 mb-8">
                {page > 1 && (
                  <button
                    onClick={() => fetchProperties(page - 1)}
                    className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center text-xs font-bold transition shadow-sm"
                  >
                    ←
                  </button>
                )}
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => Math.abs(p - page) <= 2)
                  .map((p) => (
                    <button
                      key={p}
                      onClick={() => fetchProperties(p)}
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition shadow-sm ${
                        p === page
                          ? "bg-[#1E40AF] text-white"
                          : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                {page < totalPages && (
                  <button
                    onClick={() => fetchProperties(page + 1)}
                    className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center text-xs font-bold transition shadow-sm"
                  >
                    →
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="mb-12">
            <MapView properties={visible} />
          </div>
        )}
      </section>

      {filtersModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
          onClick={() => setFiltersModalOpen(false)}
        >
          <div
            className="bg-white w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
              <h2 className="text-lg font-bold text-slate-900">Filters</h2>
              <button
                type="button"
                onClick={() => setFiltersModalOpen(false)}
                className="p-1.5 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-2">
                  Suburb or postcode
                </label>
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="e.g. Inner West, NSW or 2042"
                    value={searchInput}
                    onChange={(e) => {
                      setSearchInput(e.target.value);
                      setSearch(e.target.value);
                    }}
                    className="w-full h-11 pl-10 pr-9 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-800 transition"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput("");
                        setSearch("");
                      }}
                      className="absolute right-3 text-slate-400 hover:text-slate-600 text-xs font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <hr className="border-slate-200" />

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Property type
                </h3>
                <div className="space-y-2.5">
                  <FilterCheckbox
                    checked={selectedPropertyTypes.length === 0}
                    onChange={() => setSelectedPropertyTypes([])}
                    label="All types"
                  />
                  {propertyTypeOptions.map((typeOpt) => (
                    <FilterCheckbox
                      key={typeOpt}
                      checked={selectedPropertyTypes.includes(typeOpt)}
                      onChange={() =>
                        setSelectedPropertyTypes((prev) =>
                          prev.includes(typeOpt)
                            ? prev.filter((t) => t !== typeOpt)
                            : [...prev, typeOpt],
                        )
                      }
                      label={typeOpt}
                    />
                  ))}
                </div>
              </div>

              <hr className="border-slate-200" />

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Weekly rent ($ / week)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Min
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                        $
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        placeholder="Any"
                        value={minRentInput}
                        onChange={(e) => setMinRentInput(e.target.value)}
                        className="w-full h-11 pl-7 pr-4 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-800 transition"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Max
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                        $
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        placeholder="Any"
                        value={maxRentInput}
                        onChange={(e) => setMaxRentInput(e.target.value)}
                        className="w-full h-11 pl-7 pr-4 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-800 transition"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <hr className="border-slate-200" />

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Bedrooms
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Min
                    </label>
                    <div className="relative">
                      <select
                        value={minBeds}
                        onChange={(e) => setMinBeds(Number(e.target.value))}
                        className="w-full h-11 px-4 pr-9 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white appearance-none focus:outline-none focus:border-slate-800 cursor-pointer"
                      >
                        <option value={0}>Any</option>
                        <option value={1}>1</option>
                        <option value={2}>2</option>
                        <option value={3}>3</option>
                        <option value={4}>4</option>
                        <option value={5}>5</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Max
                    </label>
                    <div className="relative">
                      <select
                        value={maxBeds}
                        onChange={(e) => setMaxBeds(Number(e.target.value))}
                        className="w-full h-11 px-4 pr-9 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white appearance-none focus:outline-none focus:border-slate-800 cursor-pointer"
                      >
                        <option value={0}>Any</option>
                        <option value={1}>1</option>
                        <option value={2}>2</option>
                        <option value={3}>3</option>
                        <option value={4}>4</option>
                        <option value={5}>5+</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>
              </div>

              <hr className="border-slate-200" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-3">
                    Bathrooms
                  </h3>
                  <div className="relative">
                    <select
                      value={minBaths}
                      onChange={(e) => setMinBaths(Number(e.target.value))}
                      className="w-full h-11 px-4 pr-9 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white appearance-none focus:outline-none focus:border-slate-800 cursor-pointer"
                    >
                      <option value={0}>Any</option>
                      <option value={1}>1+</option>
                      <option value={2}>2+</option>
                      <option value={3}>3+</option>
                      <option value={4}>4+</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-3">
                    Car spaces
                  </h3>
                  <div className="relative">
                    <select
                      value={minCarSpaces}
                      onChange={(e) => setMinCarSpaces(Number(e.target.value))}
                      className="w-full h-11 px-4 pr-9 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white appearance-none focus:outline-none focus:border-slate-800 cursor-pointer"
                    >
                      <option value={0}>Any</option>
                      <option value={1}>1+</option>
                      <option value={2}>2+</option>
                      <option value={3}>3+</option>
                      <option value={4}>4+</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              <hr className="border-slate-200" />

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Move in from
                </h3>
                <input
                  type="date"
                  value={moveInDate}
                  onChange={(e) => setMoveInDate(e.target.value)}
                  className="w-full sm:w-1/2 h-11 px-4 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:border-slate-800 cursor-pointer"
                />
              </div>

              <hr className="border-slate-200" />

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Accessibility &amp; Pets
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Pets policy
                    </label>
                    <div className="relative">
                      <select
                        value={petsPolicy}
                        onChange={(e) => setPetsPolicy(e.target.value)}
                        className="w-full h-11 px-4 pr-9 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white appearance-none focus:outline-none focus:border-slate-800 cursor-pointer"
                      >
                        <option value="">Any</option>
                        <option value="ALLOWED">Allowed</option>
                        <option value="CASE_BY_CASE">Case-by-case</option>
                        <option value="NOT_ALLOWED">Not allowed</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                  <div className="flex items-end pb-2">
                    <FilterCheckbox
                      checked={disabilityFriendlyOnly}
                      onChange={() => setDisabilityFriendlyOnly((v) => !v)}
                      label="Disability-friendly home only"
                    />
                  </div>
                </div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Accessibility features
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6">
                  {ACCESSIBILITY_OPTIONS.map((opt) => (
                    <FilterCheckbox
                      key={opt}
                      checked={selectedAccessibility.includes(opt)}
                      onChange={() =>
                        setSelectedAccessibility((prev) =>
                          prev.includes(opt)
                            ? prev.filter((o) => o !== opt)
                            : [...prev, opt],
                        )
                      }
                      label={opt}
                    />
                  ))}
                </div>
              </div>

              <hr className="border-slate-200" />

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Outdoor features
                </h3>
                {!showMoreOutdoor ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6">
                    {POPULAR_OUTDOOR_PREVIEW.map((feat) => (
                      <FilterCheckbox
                        key={feat}
                        checked={selectedOutdoor.includes(feat)}
                        onChange={() =>
                          setSelectedOutdoor((prev) =>
                            prev.includes(feat)
                              ? prev.filter((f) => f !== feat)
                              : [...prev, feat],
                          )
                        }
                        label={feat}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-5">
                    {Object.keys(OUTDOOR_OPTIONS).map((catKey) => (
                      <div key={catKey}>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                          {formatCategoryLabel(catKey)}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6">
                          {OUTDOOR_OPTIONS[catKey].map((feat) => (
                            <FilterCheckbox
                              key={catKey + "-" + feat}
                              checked={selectedOutdoor.includes(feat)}
                              onChange={() =>
                                setSelectedOutdoor((prev) =>
                                  prev.includes(feat)
                                    ? prev.filter((f) => f !== feat)
                                    : [...prev, feat],
                                )
                              }
                              label={feat}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowMoreOutdoor((v) => !v)}
                  className="mt-3 text-sm font-semibold text-[#1761d7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {showMoreOutdoor
                    ? "Show fewer outdoor features"
                    : "Show more outdoor features"}
                </button>
              </div>

              <hr className="border-slate-200" />

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Indoor features
                </h3>
                {!showMoreIndoor ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6">
                    {POPULAR_INDOOR_PREVIEW.map((feat) => (
                      <FilterCheckbox
                        key={feat}
                        checked={selectedInterior.includes(feat)}
                        onChange={() =>
                          setSelectedInterior((prev) =>
                            prev.includes(feat)
                              ? prev.filter((f) => f !== feat)
                              : [...prev, feat],
                          )
                        }
                        label={feat}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-5">
                    {(
                      Object.keys(INTERIOR_OPTIONS) as Array<
                        keyof InteriorState
                      >
                    ).map((catKey) => (
                      <div key={catKey}>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                          {formatCategoryLabel(catKey)}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6">
                          {INTERIOR_OPTIONS[catKey].map((feat) => (
                            <FilterCheckbox
                              key={catKey + "-" + feat}
                              checked={selectedInterior.includes(feat)}
                              onChange={() =>
                                setSelectedInterior((prev) =>
                                  prev.includes(feat)
                                    ? prev.filter((f) => f !== feat)
                                    : [...prev, feat],
                                )
                              }
                              label={feat}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowMoreIndoor((v) => !v)}
                  className="mt-3 text-sm font-semibold text-[#1761d7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {showMoreIndoor
                    ? "Show fewer indoor features"
                    : "Show more indoor features"}
                </button>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={clearAll}
                className="px-5 py-2.5 rounded-full border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Clear filter
              </button>
              <button
                type="button"
                onClick={() => {
                  setFiltersModalOpen(false);
                  fetchProperties(1);
                }}
                className="px-8 py-2.5 rounded-full bg-[#0F7A4A] hover:bg-[#0c623b] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
              >
                Search ({visible.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default FindProperty;
