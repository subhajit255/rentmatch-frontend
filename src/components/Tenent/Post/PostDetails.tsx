import { ArrowLeft, Calendar, ChevronLeft, ChevronRight, Loader, MapPin, MessageSquare } from "lucide-react";
import { IMAGES } from "../../../../src/assets";
import React, { useEffect, useState } from "react";
import { Card, CardContent } from "../../ui/card";
import { Button } from "../../ui/button";
import ToggleButton from "../../ChildComponent/ToggleButton";
import Icon from "../../icons/icon";
import DropDown from "../../ui/dropDown";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getAllProperty } from "../../../../src/actions/property";
import Property from "../../ChildComponent/Common/Property";
import PostRequest from "../../ChildComponent/Common/PostRequest";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { deleteMyPostApi, getPostDetails, postReceiveRequestApi, statusChangeOfMyPostApi } from "../../../../src/actions/myPost";
import { toast } from "../../../../src/custom-hooks/use-toast";
import { queryClient } from "../../../../src/lib/queryClient";
import { useClickOutside } from "../../../../src/custom-hooks/use-clickOutside";
import { useModal } from "../../../../src/context/modalProvider";

const PostDetails: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const id = location.pathname.split('/').pop();
    const [list, setList] = useState<any[]>([]);
    const [requestList, setRequestList] = useState<any[]>([]);
    const [post, setPost] = useState<any>(null);
    const [pagination, setPagination] = useState<any>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [limit, setLimit] = useState(6);
    const [isToggled, setIsToggled] = useState<boolean>(false);
    const dropDownref = React.useRef<{ [key: string]: HTMLDivElement | null }>({});
    const [openRowId, setOpenRowId] = useState<string | null>(null);
    const { openModal, setParameters } = useModal();
    const responseQty = 2; // Example response quantity

    const handleCardClick = (id: string) => {
        setSelectedId(selectedId === id ? null : id); // Toggle selection
    };

    const { data: property, isLoading } = useQuery({
        queryKey: ['allProperty', currentPage, limit],
        queryFn: () => getAllProperty({ page: currentPage, limit }),
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
    });

    const { data: postDetails, isLoading: isPostDetailsLoading } = useQuery({
        queryKey: ['postDetails', id],
        queryFn: () => getPostDetails(id!),
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        enabled: !!id,
    });

    console.log(postDetails, "postDetails")

    const { data: postRequestList, isLoading: isPostRequestListLoading, isFetching, status } = useQuery({
        queryKey: ['postRequestList', id],
        queryFn: () => postReceiveRequestApi(id!),
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        enabled: !!id,
    });

    useEffect(() => {
        // setList(property?.result || []);
        // setPagination(property?.pagination || []);
        if (property) {
            setList(property.result || []);
            setPagination(property.pagination || []);
        }
        // backend returns { result: { properties: [] } }
        setRequestList(postRequestList?.result?.properties ?? []);
        // setPost(postDetails?.result || null);
        // setIsToggled(postDetails?.result?.is_active);
        if (postDetails) {
            setPost(postDetails.result || null);
            setIsToggled(postDetails.result?.is_active ?? false);
        }

    }, [property, postDetails, postRequestList]);


    const totalPages = Math.max(1, Number(pagination?.totalPages ?? pagination?.total_pages ?? 1));
    const approvedList = list.filter((p: any) => p.status === "APPROVED");
    const handleNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage((prev) => prev + 1);
        }
    };

    const handlePreviousPage = () => {
        if (currentPage > 1) {
            setCurrentPage((prev) => prev - 1);
        }
    };

    const { mutate: updatePostStatus, isPending } = useMutation({
        mutationFn: (id: string) => statusChangeOfMyPostApi(id),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['postDetails'] });
            queryClient.invalidateQueries({ queryKey: ['myPost'] });
            const isActive = data?.result?.is_active;
            setIsToggled(isActive ? true : false);
            toast({
                title: `Post ${isActive ? 'Activated' : 'Deactivated'} Successfully`,
                description: `Your post has been ${isActive ? 'activated' : 'deactivated'} successfully.`,
                variant: "success",
            });
        },
        onError: (error) => {
            // console.log("error ::: ", error);
            toast({
                title: `Failed to Update Post`,
                description: `An error occurred while updating the post. Please try again.`,
                variant: "error",
            })
        },
    });

    const { mutate: deletePost } = useMutation({
        mutationFn: (postId: string) => deleteMyPostApi(postId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['myPost'] });
            toast({
                title: `Post Deleted Successfully`,
                description: `Your post has been deleted.`,
                variant: "success",
            });
            navigate("/my-posts");
        },
        onError: () => {
            toast({
                title: `Failed to Delete Post`,
                description: `An error occurred while deleting the post. Please try again.`,
                variant: "error",
            })
        },
    });

    if (dropDownref) {
        useClickOutside(dropDownref, () => {
            setOpenRowId?.(null); // Close dropdown when clicking outside
        }, true, openRowId);
    }

    const handleAction = (e: any, actionName: string) => {
        if (actionName === "Edit") {
            navigate(`/edit-post`,
                {
                    state: {
                        ...postDetails?.result,
                        property_type_object_id: postDetails?.result?.property_type_object_id?._id,
                        amenities: postDetails?.result?.amenities?.[0]?.split(",") || [],
                        garages: postDetails?.result?.garages?.toString() ?? "",
                        bathrooms: postDetails?.result?.bathrooms?.toString() ?? "",
                        bedrooms: postDetails?.result?.bedrooms?.toString() ?? "",
                        balcony: postDetails?.result?.balcony?.toString() ?? ""
                    }
                });
        } else if (actionName === "Remove") {
            openModal("remove")
            setParameters({
                header: `Are you sure you want to permanently delete this record?`,
                description: `This action cannot be undone and may affect related data.`,
                fn: () => deletePost(post?._id)
            })
        }
    };

    if (isPostDetailsLoading) {
        <div>Loading.........</div>
    }
    return (
        <div className="common-container">
            <div className="w-full mx-auto flex flex-col gap-5">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">Post Details</h2>
                    <Link
                        to="/my-posts"
                        className="border border-primary text-primary hover:bg-primary hover:text-white font-semibold text-xs sm:text-sm px-5 py-2 rounded-full flex items-center gap-1.5 transition-all shadow-2xs"
                    >
                        <ArrowLeft className="w-4 h-4 stroke-[2]" />
                        Back
                    </Link>
                </div>
                <div className="space-y-6 overflow-y-auto thin-scrollbar  scrollbar-hidden" >
                    <div className="bg-white rounded-lg p-2">
                        <Card className={`overflow-hidden relative z-[9] transition-shadow mb-5 p-2 border border-card-border`}>
                            <div className="flex justify-between">
                                <CardContent className="flex-1 p-2">
                                    <div className="flex items-center gap-3">
                                        <h3 className="font-semibold text-gray-900 text-lg">
                                            {post?.subject || ""}
                                        </h3>
                                        {post?.move_in_requirements === "less_than_15_days" && (
                                            <p
                                                className="font-sans font-medium border border-[#C10664] px-[10px] text-xs rounded-xl bg-[#C10664] text-white">
                                                Urgent
                                            </p>
                                        )}
                                    </div>
                                    <p className="font-sanstext-xs">
                                        {post?.about_post || ""}
                                    </p>

                                    <div className="flex items-center mb-3 mt-2 gap-10">
                                        <div className="flex items-center text-gray-600">
                                            <MapPin className="h-3 w-3 mr-1" />
                                            <span className="text-xs">
                                                {post?.location || ""}
                                            </span>
                                        </div>
                                        <div className="flex items-center text-gray-600">
                                            <Calendar className="h-4 w-4 mr-1" />
                                            <span className="text-xs px-2">
                                                {new Date(post?.created_date).toLocaleString("en-GB", {
                                                    day: "2-digit",
                                                    month: "short",
                                                    year: "numeric",
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                    hour12: false
                                                }).replace(",", " |")}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-start sm:gap-1">
                                        <div className="flex items-center gap-1 pr-3">
                                            <span
                                                className="font-sans font-normal text-muted-foreground tracking-[0] leading-[19.6px] text-xs">
                                                Price:
                                            </span>
                                            <span
                                                className="font-sans font-semibold text-primary tracking-[0] leading-[19.6px] text-xs">
                                                ${post?.start_price || 0} - ${post?.end_price || 0}
                                            </span>
                                        </div>

                                        <div
                                            className="flex items-center border-l border-l-sidebar-border px-3 gap-1">
                                            <span
                                                className="font-sans font-normal text-muted-foreground tracking-[0] leading-[19.6px] text-xs">
                                                Property Type:
                                            </span>
                                            <span
                                                className="font-sans font-semibold text-primary tracking-[0] leading-[19.6px] text-xs">
                                                {post?.property_type_object_id?.name || ''}

                                            </span>
                                        </div>

                                        <div
                                            className="flex items-center border-l border-l-sidebar-border px-3 gap-1">
                                            <span
                                                className="font-sans font-normal text-muted-foreground tracking-[0] leading-[19.6px] text-xs">
                                                Size:
                                            </span>
                                            <span
                                                className="font-sans font-semibold text-primary tracking-[0] leading-[19.6px] text-xs">
                                                {post?.start_size} sqm - {post?.end_size} sqm
                                            </span>
                                        </div>

                                        <div
                                            className="flex items-center border-l border-l-sidebar-border px-3 gap-1">
                                            <span
                                                className="font-sans font-normal text-muted-foreground tracking-[0] leading-[19.6px] text-xs">
                                                No Of Bed Rooms -
                                            </span>
                                            <span
                                                className="font-sans font-semibold text-primary tracking-[0] leading-[19.6px] text-xs">
                                                {post?.bedrooms || 0}
                                            </span>
                                        </div>

                                        <div
                                            className="flex items-center border-l border-l-sidebar-border px-3 gap-1">
                                            <span
                                                className="font-sans font-normal text-muted-foreground tracking-[0] leading-[19.6px] text-xs">
                                                No Of Bathroom -
                                            </span>
                                            <span
                                                className="font-sans font-semibold text-primary tracking-[0] leading-[19.6px] text-xs">
                                                {post?.bathrooms || 0}
                                            </span>
                                        </div>

                                        <div
                                            className="flex items-center border-l border-l-sidebar-border px-3 gap-1">
                                            <span
                                                className="font-sans font-normal text-muted-foreground tracking-[0] leading-[19.6px] text-xs">
                                                Garages -
                                            </span>
                                            <span
                                                className="font-sans font-semibold text-primary tracking-[0] leading-[19.6px] text-xs">
                                                {post?.garages || 0}
                                            </span>
                                        </div>

                                        <div
                                            className="flex items-center border-l border-l-sidebar-border px-3 gap-1">
                                            <span
                                                className="font-sans font-normal text-muted-foreground tracking-[0] leading-[19.6px] text-xs">
                                                Balcony -
                                            </span>
                                            <span
                                                className="font-sans font-semibold text-primary tracking-[0] leading-[19.6px] text-xs">
                                                {post?.balcony || 0}
                                            </span>
                                        </div>
                                    </div>
                                </CardContent>
                                <div
                                    className="pl-4 border-l-[1px] border-l-black/10 flex items-center gap-5 py-2">
                                    <div className="flex items-center gap-2">
                                        <div className="flex items-center gap-2">
                                            <div className="font-sanstext-foreground sm:text-sm md:text-md tracking-[0] leading-[25.2px]">
                                                Status
                                            </div>
                                            <ToggleButton onToggle={() => updatePostStatus(post?._id)} isToggled={isToggled} />
                                        </div>
                                        <div
                                            ref={(el) => { dropDownref?.current && (dropDownref.current[post?._id] = el); }}
                                            id={post?._id}
                                            className="relative flex ites-center justify-center cursor-pointer"
                                            onClick={() => setOpenRowId?.((prev: any) => (prev && prev === post?._id ? null : post?._id))}
                                        >
                                            <Icon
                                                name="EllipsisVertical"
                                                className={"w-4 h-4 " + (openRowId === post?._id ? " text-primary/10" : " text-primary")}
                                            />
                                            {openRowId === post?._id &&
                                                <DropDown className="absolute z-[999] right-2 min-w-[150px] top-[calc(100%+5px)]"
                                                    list={[{ name: 'Edit', icon: 'PenBoxIcon' }, { name: 'Remove', icon: 'DeleteIcon' }]}
                                                    handleAction={handleAction} />}
                                        </div>
                                    </div>
                                    {/* <div className="flex items-center gap-2">
                                        <Icon name="MessageResponse" className={`w-5 h-5 ${requestList?.length > 0 ? "stroke-primary" : "stroke-[#A3ABB0]"}`} fill="none" />
                                        <div className={`font-sanstext-base font-medium ${requestList?.length > 0 ? 'text-primary' : 'text-[#A3ABB0]'}`}>
                                            {requestList?.length > 0 ? requestList?.length : "No"} Responses
                                        </div>
                                    </div> */}
                                </div>
                            </div>
                        </Card>
                        <hr />
                        <div className="flex flex-col lg:flex-row gap-6 pt-4">
                            <div className="w-full lg:w-3/5 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <h2 className="font-bold text-slate-900 text-lg sm:text-xl">Available Property</h2>
                                        <span className="bg-blue-50 text-blue-700 font-bold text-xs px-2.5 py-0.5 rounded-full border border-blue-200/60">
                                            {approvedList.length}
                                        </span>
                                    </div>
                                    <Select defaultValue="default">
                                        <SelectTrigger className="w-44 h-9 rounded-xl border-slate-200 bg-white text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white">
                                            <SelectItem value="default">
                                                Sort by (Default)
                                            </SelectItem>
                                            <SelectItem value="price-low">
                                                Price: Low to High
                                            </SelectItem>
                                            <SelectItem value="price-high">
                                                Price: High to Low
                                            </SelectItem>
                                            <SelectItem value="newest">Newest First</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {approvedList.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                                        {approvedList.map((property: any) => (
                                            <div key={property._id}>
                                                <Property
                                                    id={property?._id}
                                                    property={property}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="bg-slate-50/70 rounded-2xl border border-slate-200/70 p-10 text-center text-sm text-slate-500">
                                        No matching approved properties available yet.
                                    </div>
                                )}

                                {totalPages > 1 && (
                                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between w-full">
                                        <div className="w-28 flex justify-start">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={currentPage <= 1}
                                                onClick={handlePreviousPage}
                                                className="rounded-full border-slate-200 hover:border-slate-300 font-semibold text-xs text-slate-700 px-4 py-1.5 h-9 transition-all flex items-center gap-1.5 shadow-2xs bg-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                            >
                                                <ChevronLeft className="w-4 h-4" />
                                                Previous
                                            </Button>
                                        </div>

                                        <span className="text-xs sm:text-sm font-medium text-slate-600 bg-slate-100/90 border border-slate-200/60 px-4 py-1.5 rounded-full shadow-2xs">
                                            Page <span className="text-slate-900 font-bold">{currentPage}</span> of{" "}
                                            <span className="text-slate-900 font-bold">{totalPages}</span>
                                        </span>

                                        <div className="w-28 flex justify-end">
                                            {currentPage < totalPages && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={handleNextPage}
                                                    className="rounded-full border-slate-200 hover:border-slate-300 font-semibold text-xs text-slate-700 px-4 py-1.5 h-9 transition-all flex items-center gap-1.5 shadow-2xs bg-white cursor-pointer"
                                                >
                                                    Next
                                                    <ChevronRight className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="w-full lg:w-2/5">
                                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
                                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                        <div className="flex items-center gap-2">
                                            <h4 className="font-bold text-slate-900 text-base">Responses</h4>
                                            <span className="bg-slate-100 text-slate-700 font-semibold text-xs px-2 py-0.5 rounded-full">
                                                {requestList?.length || 0}
                                            </span>
                                        </div>
                                    </div>

                                    {requestList?.length > 0 ? (
                                        <div className="space-y-3 max-h-[65vh] overflow-y-auto thin-scrollbar pr-1">
                                            {requestList?.map((property: any, index: number) => (
                                                <PostRequest key={property?._id || index} type={false} property={property} id={property?._id} />
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="rounded-xl bg-slate-50/80 border border-dashed border-slate-200 py-16 px-6 flex flex-col items-center justify-center text-center gap-2.5">
                                            <div className="w-11 h-11 rounded-full bg-blue-50 text-[#2B52BA] flex items-center justify-center">
                                                <MessageSquare className="w-5 h-5" />
                                            </div>
                                            <p className="text-sm font-semibold text-slate-800">No responses yet</p>
                                            <p className="text-xs text-slate-500 max-w-xs">
                                                When a landlord or property manager sends an invitation for this brief, it will appear here.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default PostDetails;