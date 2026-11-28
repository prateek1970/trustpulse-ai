import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const AboutPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="w-full min-h-[calc(100vh-11.5rem)] flex items-stretch justify-center">
      <section className="w-full bg-[#FFFFFF] border-2 border-[#A6ABA3] rounded-3xl p-10 sm:p-16 md:p-24 shadow-sm flex flex-col items-center justify-center text-center">
        <span className="inline-block w-16 h-1 rounded-full bg-[#D3A6B3] mb-6" />

        <h2 className="font-display italic font-bold text-6xl sm:text-7xl md:text-8xl tracking-wide text-[#257A95] leading-tight">
          Trustpluse-AI
        </h2>

        <p className="mt-5 text-sm sm:text-base md:text-lg text-[#292B2B] font-medium max-w-4xl">
          AI-powered payment investigation and resolution for transparent, trustworthy transactions.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => navigate('/portal')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#257A95] hover:bg-[#185D73] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            Open Cardholder Portal <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('/ops')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D4CA99] hover:bg-[#D4CA99]/80 text-[#292B2B] border border-[#A6ABA3] text-xs sm:text-sm font-semibold transition-all"
          >
            Ops Cockpit (HITL)
          </button>
        </div>
      </section>
    </div>
  );
};
