import React from "react";
import { Label } from "../../ui/label";
import { Input } from "../../ui/input";
import { Checkbox } from "../../ui/checkbox";
import { AccessibilityState } from "@/src/types/property";
import { Info } from "lucide-react";

const ACCESSIBILITY_FEATURES = [
  "Step-free entry",
  "Wide doorways",
  "Accessible bathroom",
  "Roll-in shower",
  "Lift access",
  "Accessible parking",
  "Handrails",
  "Level thresholds",
];

const CONFIRMATION_OPTIONS: Array<{
  value: AccessibilityState["confirmation_method"];
  label: string;
}> = [
  { value: "OWNER_STATEMENT", label: "Owner statement" },
  { value: "PHOTOS_ADDED", label: "Photos added" },
  { value: "INSPECTED_BY_AGENCY", label: "Inspected by agency" },
];

type AccessibilityFeaturesProps = {
  accessibility: AccessibilityState;
  setAccessibility: React.Dispatch<React.SetStateAction<AccessibilityState>>;
};

const AccessibilityFeatures: React.FC<AccessibilityFeaturesProps> = ({
  accessibility,
  setAccessibility,
}) => {
  const toggleFeature = (feature: string, checked: boolean) => {
    setAccessibility((prev) => ({
      ...prev,
      features: checked
        ? [...(prev.features || []), feature]
        : (prev.features || []).filter((f) => f !== feature),
    }));
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="text-xs text-slate-500 -mt-2">
        Optional. Tell renters about step-free access and similar features. Features are matched on the home, not on any person.
      </p>

      {/* Disability-friendly home toggle */}
      <div className="flex items-center gap-3">
        <Label className="text-sm font-medium text-slate-800">
          Disability-friendly home
        </Label>
        <button
          type="button"
          role="switch"
          aria-checked={accessibility.is_disability_friendly}
          onClick={() =>
            setAccessibility((prev) => ({
              ...prev,
              is_disability_friendly: !prev.is_disability_friendly,
            }))
          }
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
            accessibility.is_disability_friendly ? "bg-emerald-500" : "bg-slate-200"
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              accessibility.is_disability_friendly ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>

      {/* Accessibility features checkboxes */}
      <div className="flex flex-col gap-3">
        <Label className="text-sm font-medium text-slate-700">
          Accessibility features
        </Label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {ACCESSIBILITY_FEATURES.map((feat) => {
            const checked = (accessibility.features || []).includes(feat);
            return (
              <label
                key={feat}
                htmlFor={`acc-${feat}`}
                className="flex items-center gap-2 cursor-pointer text-sm text-slate-700"
              >
                <Checkbox
                  id={`acc-${feat}`}
                  checked={checked}
                  onChangeCapture={(e: any) =>
                    toggleFeature(feat, Boolean(e.target?.checked))
                  }
                />
                <span>{feat}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Narrowest doorway */}
      <div className="max-w-xs flex flex-col gap-2">
        <Label className="text-sm font-medium text-slate-700">
          Narrowest doorway
        </Label>
        <div className="flex items-center rounded-md border border-input bg-white overflow-hidden">
          <Input
            type="text"
            inputMode="numeric"
            value={accessibility.narrowest_doorway_mm || ""}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "" || (/^\d+$/.test(val) && val.length <= 5)) {
                setAccessibility((prev) => ({
                  ...prev,
                  narrowest_doorway_mm: val,
                }));
              }
            }}
            placeholder="e.g. 850"
            className="border-0 shadow-none focus-visible:ring-0"
          />
          <span className="px-3 text-xs font-medium text-slate-500 border-l bg-slate-50 h-full flex items-center">
            mm
          </span>
        </div>
      </div>

      {/* How are these confirmed? */}
      <div className="flex flex-col gap-2.5">
        <Label className="text-sm font-medium text-slate-700">
          How are these confirmed?
        </Label>
        <div className="flex flex-wrap gap-6">
          {CONFIRMATION_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2 cursor-pointer text-sm text-slate-700"
            >
              <input
                type="radio"
                name="accessibility_confirmation"
                value={opt.value}
                checked={accessibility.confirmation_method === opt.value}
                onChange={() =>
                  setAccessibility((prev) => ({
                    ...prev,
                    confirmation_method: opt.value,
                  }))
                }
                className="h-4 w-4 accent-primary cursor-pointer"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Info callout */}
      <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-xs text-slate-600">
        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <span>
          Matching treats a feature as Essential-ready only when it is confirmed. Describe the home, never the person who lives there.
        </span>
      </div>
    </div>
  );
};

export default AccessibilityFeatures;
