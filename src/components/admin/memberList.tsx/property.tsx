import React, { useState } from 'react';
import { useSheet } from '../../../context/sheetProvider';
import { Sparkles, TrendingUp, CheckCircle2, XCircle, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { Button } from '../../ui/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '../../../custom-hooks/use-toast';
import { useModal } from '../../../context/modalProvider';
import { upgradeFeturedData } from '../../../actions/common';
import { adminVerifyPropertyApi } from '../../../actions/property';

// Minimal clean property listing component
const PropertiesFromOwner = ({
    _id,
    propertyList,
    propertyPage,
    propertyLimit,
    propertyTotalpage,
    setPropertyPage,
    setPropertyLimit
}: {
    _id: string;
    propertyList: any[];
    propertyPage: any
    propertyLimit: any
    propertyTotalpage: any
    setPropertyPage: (page: number) => void;
    setPropertyLimit: (limit: number) => void;
}) => {
    const queryClient = useQueryClient();
    const { openModal, setParameters, closeModal } = useModal();

    // console.log(propertyList, "<?? list")

    const { openSheet, setParameters: setDrawerParameters } = useSheet();

    const { mutate: updateToisFeatured } = useMutation({
        mutationFn: upgradeFeturedData,
        onSuccess: () => {
            // This will trigger refetch of
            queryClient.invalidateQueries({ queryKey: ['member-property-details'] });
            toast({
                title: `Property listed to featured`,
                description: ``,
                variant: "success",
            })
            closeModal()
        },
        onError: (error) => {
            // setServerError(error.response?.data?.message || 'Can not able to add user.');
            toast({
                title: `Delete Failed`,
                description: `Could not delete the property type. Please check try again.`,
                variant: "error",
            })
        },
    });

    const [rejectTarget, setRejectTarget] = useState<any | null>(null);
    const [rejectionReason, setRejectionReason] = useState('');

    const { mutate: verifyProperty, isPending: isVerifying } = useMutation({
        mutationFn: ({ propertyId, status, rejection_reason }: { propertyId: string; status: "APPROVED" | "REJECTED" | "SUBMITTED"; rejection_reason?: string }) =>
            adminVerifyPropertyApi(propertyId, status, rejection_reason),
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: ['member-property-details'] });
            queryClient.invalidateQueries({ queryKey: ['admin-property-approvals'] });
            setRejectTarget(null);
            setRejectionReason('');
            toast({
                title: `Property Updated`,
                description: res?.message || `Property status updated.`,
                variant: "success",
            });
        },
        onError: () => {
            toast({
                title: `Update Failed`,
                description: `Could not update property status. Please try again.`,
                variant: "error",
            });
        },
    });

    const isFeatureChange = (id: string) => {
        openModal("remove")
        setParameters({
            header: `Are you sure you want to featured this property?`,
            actionBtn: "Confirm",
            outlineBtn: true,
            description: ``,
            fn: () => updateToisFeatured(id)
        })
    }

    if (!propertyList || propertyList.length === 0) {
        return (
            <div className="p-8 text-center text-gray-500">
                No properties found.
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <h2 className="text-2xl font-bold mb-6">Your Properties</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {propertyList.map((property) => {
                    const basic = property.property_details?.basic || {};
                    const rent = property.property_details?.rent_details || {};

                    const name = basic.property_name || 'Unnamed Property';
                    const location = basic.full_address || basic.region_area || basic.subrup || 'Location not specified';
                    const price = rent.weekly_rent_price
                        ? `$${rent.weekly_rent_price}/week`
                        : rent.monthly_rent_price
                            ? `$${rent.monthly_rent_price}/week`
                            : 'Price on request';

                    const postedDate = property.createdAt
                        ? new Date(property.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                        })
                        : '—';

                    // Placeholder image (you can replace with real property image when available)
                    const imageUrl = basic.img
                        ? `/api/images/${basic.img}` // adjust according to your backend
                        : 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop';

                    return (
                        <div
                            key={property._id}
                            className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-200"
                        >
                            {/* Image */}
                            <div className="relative h-48 overflow-hidden">
                                <img
                                    src={imageUrl}
                                    alt={name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).src =
                                            'https://images.unsplash.com/photo-1560518883-2e5c3868c2a0?w=800&auto=format&fit=crop';
                                    }}
                                />
                                {/* Status badge */}
                                <div
                                    className={`absolute top-3 left-3 text-white text-xs font-semibold px-2.5 py-1 rounded-full ${
                                        property.status === 'APPROVED'
                                            ? 'bg-emerald-600'
                                            : property.status === 'REJECTED'
                                                ? 'bg-rose-600'
                                                : 'bg-blue-600'
                                    }`}
                                >
                                    {property.status === 'APPROVED'
                                        ? 'Approved'
                                        : property.status === 'REJECTED'
                                            ? 'Rejected'
                                            : 'Submitted'}
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-5">
                                <h3 className="font-semibold text-lg mb-1 line-clamp-2">{name}</h3>
                                <p className="text-gray-600 text-sm mb-3 line-clamp-1">{location}</p>

                                <div className="flex justify-between items-center mb-4">
                                    <div className="text-xl font-bold text-green-700">{price}</div>
                                    <div className="text-xs text-gray-500">
                                        Posted: {postedDate}
                                    </div>
                                </div>

                                {/* View Details & Verification Actions */}
                                <div className='flex gap-2 mb-2'>
                                    <Button
                                        onClick={() => isFeatureChange(property?._id)}
                                        className='right-3 top-1 rounded-full w-10 h-9 p-0 cursor-pointer flex items-center jistify-center hover:bg-primary/20'
                                        variant="outline"
                                        title={`Feturered this property`}
                                    >
                                        <TrendingUp fill={property.isFetured ? 'yellow' : undefined} size={18} />
                                    </Button>
                                    <button
                                        onClick={() => {
                                            setDrawerParameters({
                                                id: property._id,
                                                property: property,
                                            });
                                            openSheet("propertyDetails");
                                        }}
                                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors text-sm"
                                    >
                                        View Details
                                    </button>
                                </div>
                                <div className="flex gap-2">
                                    {property.status !== 'REJECTED' && (
                                        <button
                                            disabled={isVerifying}
                                            onClick={() => {
                                                setRejectTarget(property);
                                                setRejectionReason('');
                                            }}
                                            className="flex-1 flex items-center justify-center gap-1 border border-rose-300 text-rose-700 hover:bg-rose-50 font-medium py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                                        >
                                            <XCircle size={14} />
                                            Reject
                                        </button>
                                    )}
                                    {property.status !== 'APPROVED' && (
                                        <button
                                            disabled={isVerifying}
                                            onClick={() => verifyProperty({ propertyId: property._id, status: 'APPROVED' })}
                                            className="flex-1 flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
                                        >
                                            <CheckCircle2 size={14} />
                                            Accept
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <Dialog.Root
                open={Boolean(rejectTarget)}
                onOpenChange={(open) => {
                    if (!open) {
                        setRejectTarget(null);
                        setRejectionReason('');
                    }
                }}
            >
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 bg-black/40 z-50" />
                    <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-white rounded-xl shadow-xl border border-slate-200 p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <Dialog.Title className="text-lg font-semibold text-slate-900">
                                Reject Property
                            </Dialog.Title>
                            <Dialog.Close asChild>
                                <button type="button" className="text-slate-400 hover:text-slate-600 cursor-pointer">
                                    <X className="w-5 h-5" />
                                </button>
                            </Dialog.Close>
                        </div>
                        <p className="text-sm text-slate-600">
                            Provide a reason for rejecting this property so the landlord can update and resubmit it.
                        </p>
                        <textarea
                            rows={4}
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Enter rejection reason..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                        <div className="flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setRejectTarget(null);
                                    setRejectionReason('');
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                disabled={isVerifying}
                                className="bg-rose-600 hover:bg-rose-700 text-white"
                                onClick={() => {
                                    const reason = rejectionReason.trim();
                                    if (!reason) {
                                        toast({
                                            title: 'Reason Required',
                                            description: 'Please provide a rejection reason.',
                                            variant: 'error',
                                        });
                                        return;
                                    }
                                    verifyProperty({
                                        propertyId: rejectTarget._id,
                                        status: 'REJECTED',
                                        rejection_reason: reason,
                                    });
                                }}
                            >
                                {isVerifying ? 'Rejecting...' : 'Confirm Reject'}
                            </Button>
                        </div>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>

            {/* Pagination */}
            {/* {propertyTotalpage > 1 && (
                <div className="mt-10 flex items-center justify-center gap-4">
                    <button
                        onClick={() => {
                            const newPage = Math.max(1, propertyPage - 1);
                            setPropertyPage(newPage);
                            setPropertyPage(newPage);
                        }}
                        disabled={propertyPage === 1}
                        className="px-5 py-2 bg-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-300 transition"
                    >
                        Previous
                    </button>

                    <span className="text-sm font-medium">
                        Page {propertyPage} of {propertyTotalpage}
                    </span>

                    <button
                        onClick={() => {
                            const newPage = Math.min(propertyTotalpage, propertyPage + 1);
                            setPropertyPage(newPage);
                        }}
                        disabled={propertyPage === propertyTotalpage}
                        className="px-5 py-2 bg-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-300 transition"
                    >
                        Next
                    </button>
                </div>
            )} */}
        </div>
    );
};

export default PropertiesFromOwner;