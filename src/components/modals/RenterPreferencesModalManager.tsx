import React, { useState, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../context/AuthContext";
import { getTenantPreferencesApi } from "../../actions/tenantPreferences";
import MatchingPreferencesModal from "./MatchingPreferencesModal";

export const openMatchingPreferencesModal = () => {
  window.dispatchEvent(new CustomEvent("open-matching-preferences"));
};

const RenterPreferencesModalManager: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  // Sync preference status quietly without auto-opening the modal
  const checkPreferences = useCallback(async () => {
    if (!user || user.role !== "TENANT") return;
    try {
      await getTenantPreferencesApi(user.id || user._id);
    } catch {
      // Ignore silent background check errors
    }
  }, [user]);

  useEffect(() => {
    checkPreferences();
  }, [checkPreferences]);

  // Global listener for clicking on any Add Preference / Rental Preferences button
  useEffect(() => {
    const handleOpenEvent = () => {
      setIsOpen(true);
    };

    window.addEventListener("open-matching-preferences", handleOpenEvent);
    return () => {
      window.removeEventListener("open-matching-preferences", handleOpenEvent);
    };
  }, []);

  if (!user || user.role !== "TENANT") return null;

  return (
    <MatchingPreferencesModal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      onSaved={() => {
        setIsOpen(false);
        queryClient.invalidateQueries({ queryKey: ["tenant-preferences"] });
        queryClient.invalidateQueries({ queryKey: ["allProperty"] });
        queryClient.invalidateQueries({ queryKey: ["property"] });
        queryClient.invalidateQueries({ queryKey: ["wishlistProperty"] });
        queryClient.invalidateQueries({ queryKey: ["postList"] });
      }}
    />
  );
};

export default RenterPreferencesModalManager;
