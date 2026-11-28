import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, RotateCw } from 'lucide-react';
import FlipCard from './FlipCard';

export const AboutPage: React.FC = () => {
  const navigate = useNavigate();

  const stopCardFlip = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const frontFace = (
    <div className="h-full w-full px-6 py-8 sm:px-12 sm:py-12 flex flex-col items-center justify-center text-center">
      <span className="inline-block w-14 h-1 rounded-full bg-[#D3A6B3] mb-4" />

      <h2 className="hero-cursive text-[clamp(3.5rem,7.8vw,7rem)] text-[#257A95] leading-[1.25] pb-1">
        Trustpluse-AI
      </h2>

      <p className="mt-5 text-sm sm:text-base text-[#292B2B]/85 font-medium max-w-2xl leading-relaxed">
        AI-powered payment investigation and resolution for transparent, trustworthy transactions.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
        <button
          type="button"
          onPointerDown={stopCardFlip}
          onClick={(e) => {
            stopCardFlip(e);
            navigate('/portal');
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#257A95] hover:bg-[#185D73] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
        >
          Open Cardholder Portal <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onPointerDown={stopCardFlip}
          onClick={(e) => {
            stopCardFlip(e);
            navigate('/ops');
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4CA99] hover:bg-[#D4CA99]/80 text-[#292B2B] border border-[#A6ABA3] text-xs sm:text-sm font-semibold transition-all"
        >
          Ops Cockpit (HITL)
        </button>
      </div>

      <span className="mt-7 inline-flex items-center gap-1.5 text-xs text-[#292B2B]/65 font-medium">
        <RotateCw className="w-3.5 h-3.5 text-[#257A95]" />
        Click or drag to flip for About
      </span>
    </div>
  );

  const backFace = (
    <div className="h-full w-full p-8 sm:p-10 flex flex-col justify-between overflow-y-auto text-left">
      <div className="flex items-center justify-between gap-4 border-b border-[#A6ABA3]/50 pb-4">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#D3A6B3] text-[#292B2B]">
            About
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-[#292B2B]">
            What is <span className="hero-cursive text-3xl text-[#257A95] mx-0.5">Trustpluse-AI</span>?
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-[#292B2B]/65 font-medium shrink-0">
          <RotateCw className="w-3.5 h-3.5 text-[#257A95]" />
          Flip back
        </span>
      </div>

      <div className="space-y-6 my-auto py-4">
        <p className="text-sm text-[#292B2B]/90 leading-relaxed max-w-3xl">
          Trustpluse-AI helps customers and merchants quickly resolve failed, pending, delayed,
          duplicate, or mismatched online payments—turning confusing gateway records into clear,
          evidence-backed answers.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#257A95] mb-2.5">
              How It Works
            </h4>
            <ol className="space-y-2 text-xs sm:text-sm text-[#292B2B]/85 list-decimal list-inside leading-relaxed">
              <li>Explain your issue by voice (ElevenLabs) or text.</li>
              <li>Nasiko AI agents verify Paytm records, risk, and ledger match.</li>
              <li>Receive an instant outcome or human analyst review (HITL).</li>
            </ol>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#257A95] mb-2.5">
              How to Use
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-[#292B2B]/85 leading-relaxed">
              <li>
                <strong className="text-[#292B2B]">Customers:</strong> Open <em>Cardholder Portal</em>, tap{' '}
                <em>Tap to Speak</em> or select an order, and file a dispute.
              </li>
              <li>
                <strong className="text-[#292B2B]">Operations:</strong> Open <em>Ops Cockpit (HITL)</em> to
                review flagged cases and approve or reject claims.
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#A6ABA3]/50 pt-4">
        <span className="text-xs text-[#292B2B]/70">
          Powered by Paytm Gateway, Nasiko Multi-Agent AI &amp; ElevenLabs Voice
        </span>
        <div className="flex gap-2.5">
          <button
            type="button"
            onPointerDown={stopCardFlip}
            onClick={(e) => {
              stopCardFlip(e);
              navigate('/portal');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#257A95] hover:bg-[#185D73] text-white text-xs font-semibold transition-all"
          >
            Cardholder Portal <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onPointerDown={stopCardFlip}
            onClick={(e) => {
              stopCardFlip(e);
              navigate('/ops');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D4CA99] hover:bg-[#D4CA99]/80 text-[#292B2B] border border-[#A6ABA3] text-xs font-semibold transition-all"
          >
            Ops Cockpit
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full min-h-[calc(100vh-11.5rem)] flex items-center justify-center">
      <FlipCard
        front={frontFace}
        back={backFace}
        axis="y"
        flipOnClick
        draggable
        dragDistance={420}
        tilt={false}
        glare={false}
        hoverScale={1}
        perspective={1300}
        stiffness={170}
        damping={20}
        width={1080}
        height={560}
        radius={24}
        background="#FFFFFF"
        color="#292B2B"
        shadow
        shadowColor="#292B2B"
        shadowOpacity={0.12}
        ariaLabel="Trustpluse-AI overview card — click or drag to flip"
        className="flip-card--framed"
      />
    </div>
  );
};
