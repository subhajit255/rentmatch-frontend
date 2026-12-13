import React, { useRef } from "react";
import { Link } from "react-router-dom";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { ArrowRight, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../../../../../ui/button";

const JOURNEY_CARDS = [
  {
    number: 1,
    badgeClass: "bg-emerald-50 text-emerald-600",
    title: "For Renters",
    description:
      "Create one private rental brief and get matched with suitable homes.",
    bullets: [
      "Move-in date range",
      "Accessibility needs",
      "Identity stays private",
    ],
    role: "TENANT",
    ctaLabel: "Create renter profile",
    ctaClass:
      "bg-emerald-600 hover:bg-emerald-700 hover:shadow-emerald-200",
  },
  {
    number: 2,
    badgeClass: "bg-indigo-50 text-indigo-600",
    title: "For Private Landlords",
    description: "List a rental and invite privacy-safe tenant matches.",
    bullets: [
      "Property setup wizard",
      "Transparent match reasons",
      "Chat, block and report",
    ],
    role: "LANDLORD",
    ctaLabel: "List a property",
    ctaClass: "bg-[#2f499e] hover:bg-[#253b82] hover:shadow-indigo-200",
  },
  {
    number: 3,
    badgeClass: "bg-indigo-50 text-indigo-600",
    title: "For Real Estate Professionals",
    description: "Request an Agency Account for portfolio and team access.",
    bullets: [
      "State register check",
      "Administrator approval",
      "Web portal only",
    ],
    role: "PROPERTY MANAGER",
    ctaLabel: "Request an account",
    ctaClass: "bg-[#2f499e] hover:bg-[#253b82] hover:shadow-indigo-200",
  },
];

const JourneyCard = ({ card }: { card: (typeof JOURNEY_CARDS)[number] }) => (
  <div className="bg-white rounded-[2.5rem] p-8 md:p-10 border border-gray-100 shadow-[0_10px_30px_rgba(0,0,0,0.02)] flex flex-col justify-between h-full group hover:shadow-xl transition-all duration-300">
    <div>
      <div
        className={`w-12 h-12 rounded-full ${card.badgeClass} font-bold text-lg flex items-center justify-center mb-6`}
      >
        {card.number}
      </div>
      <h3 className="font-sans font-extrabold text-2xl text-primary mb-3">
        {card.title}
      </h3>
      <p className="text-muted-foreground text-sm leading-relaxed mb-8">
        {card.description}
      </p>

      <ul className="space-y-4 mb-10">
        {card.bullets.map((bullet, idx) => (
          <li
            key={idx}
            className="flex items-center gap-3 text-gray-700 text-sm"
          >
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
            <span className="font-medium text-gray-700">{bullet}</span>
          </li>
        ))}
      </ul>
    </div>

    <Link
      to="/registration"
      onClick={() => localStorage.setItem("signup_role", card.role)}
      className="w-full"
    >
      <Button
        className={`w-full ${card.ctaClass} text-white font-semibold text-base py-6 rounded-full inline-flex items-center justify-center gap-2 shadow-md transition-all duration-300`}
      >
        {card.ctaLabel} <ArrowRight className="w-4 h-4" />
      </Button>
    </Link>
  </div>
);

const JourneySection: React.FC = () => {
  const sliderRef = useRef<Slider | null>(null);

  const sliderSettings = {
    dots: true,
    infinite: true,
    speed: 400,
    slidesToShow: 1,
    slidesToScroll: 1,
    arrows: false,
    swipeToSlide: true,
    adaptiveHeight: false,
  };

  return (
    <section className="w-full bg-slate-50 py-20 px-4 md:px-8 lg:px-[100px]">
      <div className="max-w-[1548px] mx-auto">
        {/* Header */}
        <div className="text-center mb-12 lg:mb-16">
          <h2 className="font-sans font-extrabold text-4xl text-primary mb-4">
            Choose your journey
          </h2>
          <p className="text-lg text-muted-foreground">
            Three Clear Paths, One connected platform.
          </p>
        </div>

        {/* Desktop Grid */}
        <div className="hidden lg:grid lg:grid-cols-3 gap-8">
          {JOURNEY_CARDS.map((card) => (
            <JourneyCard key={card.number} card={card} />
          ))}
        </div>

        {/* Mobile / Tablet Carousel with Left & Right Arrows */}
        <div className="lg:hidden relative px-2 sm:px-6 pb-8">
          <button
            type="button"
            aria-label="Previous journey card"
            onClick={() => sliderRef.current?.slickPrev()}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center text-primary hover:bg-slate-50 active:scale-95 transition cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <Slider ref={sliderRef} {...sliderSettings}>
            {JOURNEY_CARDS.map((card) => (
              <div key={card.number} className="px-2 py-2">
                <JourneyCard card={card} />
              </div>
            ))}
          </Slider>

          <button
            type="button"
            aria-label="Next journey card"
            onClick={() => sliderRef.current?.slickNext()}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center text-primary hover:bg-slate-50 active:scale-95 transition cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default JourneySection;
