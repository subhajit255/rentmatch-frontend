import React, { useEffect, useState } from "react";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { Card, CardContent } from "../../../../../ui/card";
import { IMAGES } from "../../../../../../assets/index";
import { useInView } from "react-intersection-observer";
import Slider from "react-slick";
import { useQuery } from "@tanstack/react-query";
import { getFeedbackCms } from "../../../../../../actions/cms/cmsPageApis";

const WORD_LIMIT = 25;
const CHAR_LIMIT = 140;

const TestimonialText = ({ text }: { text?: string }) => {
  const [expanded, setExpanded] = useState(false);
  const raw = (text || "").trim() || "N/A";
  const words = raw.split(/\s+/);
  const exceedsWords = words.length > WORD_LIMIT;
  const exceedsChars = raw.length > CHAR_LIMIT;
  const isLong = exceedsWords || exceedsChars;

  let displayText = raw;
  if (isLong && !expanded) {
    if (exceedsWords) {
      displayText = `${words.slice(0, WORD_LIMIT).join(" ")}...`;
    } else {
      displayText = `${raw.slice(0, CHAR_LIMIT)}...`;
    }
  }

  return (
    <div className="min-w-0">
      <p className="font-sans font-normal text-primary-foreground text-xs md:text-sm tracking-[0] leading-[21.6px] break-words [overflow-wrap:anywhere]">
        {displayText}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
        >
          {expanded ? "Show less" : "Load more"}
        </button>
      )}
    </div>
  );
};

const TestimonialsSection = () => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.3,
  });
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 1280,
  );

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // ___CALLING API LOGICS ________
  const { data, isLoading, isError } = useQuery({
    queryKey: ["property-feedback-cms"],
    queryFn: () => getFeedbackCms(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  });
  if (isLoading) {
    return <div>Loading...</div>;
  }

  const testimonials = data?.result ?? [];
  const totalSlides = testimonials.length;
  const maxForViewport =
    viewportWidth < 640 ? 1 : viewportWidth < 1024 ? 2 : 4;
  const slidesToShow = Math.min(maxForViewport, Math.max(1, totalSlides));

  const settings = {
    dots: totalSlides > 1,
    infinite: totalSlides > slidesToShow,
    speed: 500,
    slidesToShow,
    slidesToScroll: 1,
    autoplay: totalSlides > slidesToShow,
    autoplaySpeed: 3000,
    arrows: false,
  };

  return (
    <>
      {!isLoading &&
      !isError &&
      data &&
      testimonials.length > 0 ? (
        <section className="h-full relative py-12 px-4">
          <div className="flex flex-col gap-12 max-w-7xl mx-auto">
            <header className="flex flex-col gap-1">
              <div className="font-sans font-semibold text-primary text-lg tracking-[1.44px] leading-6">
                CLIENTS FEEDBACK
              </div>
              <h2 className="font-sans font-extrabold text-foreground text-2xl md:text-4xl tracking-[0] leading-tight md:leading-[44px]">
                What&apos;s People Says
              </h2>
            </header>

            <div
              ref={ref}
              className={`w-full min-w-0 ${inView ? "animate__animated animate__slideInLeft" : ""}`}
            >
              <Slider key={`testimonials-slider-${slidesToShow}`} {...settings}>
                {data?.result.map(
                  (
                    testimonial: {
                      _id: string;
                      member_id?: {
                        first_name?: string;
                        last_name?: string;
                        profile_image?: string;
                      };
                      avatar?: string;
                      name?: string;
                      title?: string;
                      rating: string;
                      role?: string;
                      subject?: string;
                      commend?: string;
                      profile_image?: string;
                    },
                    index: number,
                  ) => {
                    const firstName =
                      testimonial?.member_id?.first_name || testimonial?.name || "";
                    const lastName = testimonial?.member_id?.last_name || "";
                    const fullName =
                      `${firstName} ${lastName}`.trim() || "Unknown";
                    const initial =
                      (firstName || fullName).charAt(0).toUpperCase() || "U";
                    const userImage =
                      testimonial?.member_id?.profile_image ||
                      testimonial?.profile_image ||
                      testimonial?.avatar;

                    return (
                      <div key={testimonial?._id || index} className="px-2 py-3">
                        <Card
                          className="w-full max-w-[320px] sm:max-w-[340px] mx-auto bg-white rounded-[20px] shadow-[0px_0px_34px_#00000014] border border-card-border overflow-hidden"
                        >
                          <CardContent className="flex flex-col gap-3 p-6 md:p-[30px] min-w-0">
                            <img
                              className="w-10 h-10 md:w-[60px] md:h-[60px]"
                              alt="Quote icon"
                              src={IMAGES.quote}
                            />

                            <div className="flex flex-col gap-6 min-w-0">
                              <TestimonialText text={testimonial.subject} />

                              <div className="flex items-center gap-3 min-w-0">
                                {userImage ? (
                                  <img
                                    className="w-12 h-12 md:w-14 md:h-14 object-cover rounded-full flex-shrink-0"
                                    alt={fullName}
                                    src={userImage}
                                  />
                                ) : (
                                  <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-indigo-600 flex-shrink-0 flex items-center justify-center text-white font-bold text-lg md:text-xl">
                                    {initial}
                                  </div>
                                )}

                                <div className="flex flex-col justify-center gap-[4px] min-w-0 flex-1">
                                  <div className="flex flex-col gap-0.5 min-w-0">
                                    <h3 className="font-sans font-bold text-foreground text-sm md:text-lg tracking-[0] leading-[25.2px] truncate">
                                      {fullName}
                                    </h3>
                                    <p className="font-caption-caption-02 text-muted-foreground text-xs tracking-[var(--caption-caption-02-letter-spacing)] leading-[var(--caption-caption-02-line-height)] truncate">
                                      {testimonial.role}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    {Array.from({
                                      length: parseInt(testimonial.rating) || 5,
                                    }).map((_, i) => (
                                      <img
                                        key={i}
                                        className="flex-shrink-0"
                                        alt="Rating star"
                                        src={IMAGES.star}
                                      />
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    );
                  },
                )}
              </Slider>
            </div>

            {/* <div className="flex justify-center">
          <div className="flex gap-1">
            <div className="w-[23px] h-[3px] bg-primary rounded-[40px]" />
            <div className="w-[23px] h-[3px] bg-[#1563df33] rounded-[40px]" />
          </div>
        </div> */}
          </div>
        </section>
      ) : (
        <div className="text-center py-8"></div>
      )}
    </>
  );
};
export default TestimonialsSection;
