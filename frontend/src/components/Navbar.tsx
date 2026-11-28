import React from 'react';
import { Shield, Radio, CreditCard, Cpu } from 'lucide-react';

interface NavbarProps {
  activeTab: 'cardholder' | 'ops';
  setActiveTab: (tab: 'cardholder' | 'ops') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab }) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-500/30">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              TrustPulse AI
              <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium">
                Talk-N-Ops
              </span>
            </h1>
            <p className="text-xs text-slate-400">Autonomous Financial Dispute Operations</p>
          </div>
        </div>

        {/* Integration Status Pills */}
        <div className="hidden md:flex items-center space-x-3 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Paytm Staging: Verified S2S</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>ElevenLabs: Voice Active</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <Cpu className="w-3.5 h-3.5" />
            <span>Nasiko A2A: 5 Agents</span>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-slate-800/80 p-1 rounded-xl border border-slate-700/60">
          <button
            onClick={() => setActiveTab('cardholder')}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
              activeTab === 'cardholder'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Cardholder Portal
          </button>
          <button
            onClick={() => setActiveTab('ops')}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-all ${
              activeTab === 'ops'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Ops Cockpit (HITL)
          </button>
        </div>
      </div>
    </header>
  );
};
