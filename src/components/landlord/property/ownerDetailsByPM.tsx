import React, { ChangeEvent } from "react";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Textarea } from "../../ui/textarea";
import Icon from "../../icons/icon";

import { ownerDetailsbyPMType } from "@/src/types/property";
import { Required } from "../../ui/miscellenious";
import GooglePlacesAutocomplete from "../../autoCompleteGoogle";
import { useGoogleMaps } from "../../../context/GoogleMapsProvider";

/* ----------------------- PROPS ----------------------- */

type OwnerInformationProps = {
    ownerInfo: ownerDetailsbyPMType;
    setOwnerInfo: React.Dispatch<
        React.SetStateAction<ownerDetailsbyPMType>
    >;
};

/* ----------------------- COMPONENT ----------------------- */

const OwnerDetailsByPM: React.FC<OwnerInformationProps> = ({
    ownerInfo,
    setOwnerInfo,
}) => {
    const { isLoaded } = useGoogleMaps();
    /* ----------------------- HANDLERS ----------------------- */

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setOwnerInfo((prev) => ({ ...prev, [name]: value }));
    };
    /* ----------------------- UI ----------------------- */

    return (
        <div className="flex flex-col gap-5">
            <p className="text-xs text-slate-500 -mt-2">
                Why we ask: so your agency can reach the owner about this property. Only authorised agency roles can see it. It is encrypted, access is logged, and it never appears on public listings.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-2">
                    <Label>Owner first name</Label>
                    <Input
                        name="first_name"
                        value={ownerInfo.first_name}
                        onChange={handleChange}
                        placeholder="Enter first name"
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <Label>Owner middle name</Label>
                    <Input
                        name="middle_name"
                        value={ownerInfo.middle_name}
                        onChange={handleChange}
                        placeholder="Enter middle name"
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <Label>Owner last name</Label>
                    <Input
                        name="last_name"
                        value={ownerInfo.last_name}
                        onChange={handleChange}
                        placeholder="Enter last name"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                    <Label>Owner phone</Label>
                    <Input
                        name="phone_number"
                        value={ownerInfo.phone_number}
                        onChange={handleChange}
                        placeholder="Enter Australian mobile or phone"
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <Label>Owner email</Label>
                    <Input
                        name="email"
                        value={ownerInfo.email}
                        onChange={handleChange}
                        placeholder="Enter email address"
                    />
                </div>
            </div>

            <div className="flex flex-col gap-2">
                <Label>Owner address</Label>
                {isLoaded ? (
                    <GooglePlacesAutocomplete
                        value={ownerInfo.full_address || ""}
                        placeholder="Search for an Australian address..."
                        onChange={(val) =>
                            setOwnerInfo((prev) => ({ ...prev, full_address: val }))
                        }
                    />
                ) : (
                    <Input
                        name="full_address"
                        value={ownerInfo.full_address}
                        onChange={handleChange}
                        placeholder="Search for an Australian address..."
                    />
                )}
            </div>
        </div>
    );
}

export default OwnerDetailsByPM