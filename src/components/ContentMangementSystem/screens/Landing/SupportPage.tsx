import React from "react";
import ContactUsSection from "./sections/ContactUsSection/ContactUsSection";

const SupportPage: React.FC = () => {
  return (
    <div className="w-full bg-slate-50 min-h-[70vh]">
      <section className="w-full bg-white border-b border-slate-100 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-2">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-primary">
            RentMatch Support
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Need help with your account, rental brief, property listing, or
            inspections? Send us a message below and our team will get back to
            you.
          </p>
        </div>
      </section>
      <ContactUsSection />
    </div>
  );
};

export default SupportPage;
