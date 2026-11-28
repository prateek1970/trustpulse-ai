import React from 'react';
import { NavLink } from 'react-router-dom';
import { Shield, Radio, CreditCard, Cpu } from 'lucide-react';

export const Navbar: React.FC = () => {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
      isActive
        ? 'bg-[#FFFFFF] text-[#292B2B] shadow-sm'
        : 'text-[#F5F2EA] hover:bg-[#FFFFFF]/10'
    }`;

  return (
    <header className="border-b border-[#185D73] bg-[#257A95] sticky top-0 z-50 px-6 py-4 shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <NavLink to="/" className="flex items-center space-x-3">
          <div className="bg-[#FFFFFF] p-2 rounded-xl text-[#257A95] shadow-sm">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              TrustPulse AI
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#D3A6B3] text-[#292B2B] font-semibold">
                Talk-N-Ops
              </span>
            </h1>
            <p className="text-xs text-[#F5F2EA]/90">Autonomous Financial Dispute Operations</p>
          </div>
        </NavLink>

        {/* Integration Status Pills */}
        <div className="hidden lg:flex items-center space-x-2.5 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFFFFF] text-[#292B2B] border border-[#A6ABA3] font-medium">
            <CreditCard className="w-3.5 h-3.5 text-[#257A95]" />
            <span>Paytm Staging: Verified S2S</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#D3A6B3] text-[#292B2B] border border-[#A6ABA3]/40 font-medium">
            <Radio className="w-3.5 h-3.5 text-[#B52B20] animate-pulse" />
            <span>ElevenLabs: Voice Active</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#D4CA99] text-[#292B2B] border border-[#A6ABA3]/40 font-medium">
            <Cpu className="w-3.5 h-3.5 text-[#292B2B]" />
            <span>Nasiko A2A: 5 Agents</span>
          </div>
        </div>

        {/* Page Navigation */}
        <nav aria-label="Primary" className="flex bg-[#185D73] p-1 rounded-xl border border-[#FFFFFF]/20">
          <NavLink to="/" end className={navLinkClass}>
            About
          </NavLink>
          <NavLink to="/portal" className={navLinkClass}>
            Cardholder Portal
          </NavLink>
          <NavLink to="/ops" className={navLinkClass}>
            Ops Cockpit (HITL)
          </NavLink>
        </nav>
      </div>
    </header>
  );
};
