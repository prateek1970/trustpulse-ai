import React, { useEffect, useState } from 'react';
import { UserCheck, ShieldAlert, Check, X, RefreshCw } from 'lucide-react';
import { api } from '../services/api';

export const HitlCockpit: React.FC = () => {
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const res = await api.getHitlQueue();
      if (res.success && res.data) {
        setQueue(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const handleDecision = async (disputeId: string, decision: 'APPROVED' | 'REJECTED') => {
    setProcessingId(disputeId);
    try {
      const notes = prompt(`Enter operator rationale for ${decision}:`) || 'Reviewed in HITL Cockpit';
      await api.submitHitlDecision(disputeId, decision, notes);
      fetchQueue();
    } catch (err: any) {
      alert(`Error submitting decision: ${err.message}`);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-400" />
            Human-in-the-Loop (HITL) Operations Review Queue
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Claims exceeding STP limits or flagged with high risk scores requiring analyst sign-off.
          </p>
        </div>

        <button
          onClick={fetchQueue}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Queue
        </button>
      </div>

      {queue.length === 0 ? (
        <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
          <ShieldAlert className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          No disputes currently pending Human-in-the-Loop review. All low-risk claims auto-resolved via STP!
        </div>
      ) : (
        <div className="space-y-3">
          {queue.map(item => (
            <div
              key={item.id}
              className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-indigo-400">{item.order_id}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium">
                    Risk Score: {item.risk_score || '38'}/100
                  </span>
                  <span className="text-xs font-bold text-white">₹{parseFloat(item.claimed_amount).toFixed(2)}</span>
                </div>
                <p className="text-xs text-slate-300">{item.customer_statement}</p>
                <p className="text-[11px] text-slate-500 italic">Merchant: {item.merchant_name} | Reason: {item.reason_code}</p>
              </div>

              <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
                <button
                  onClick={() => handleDecision(item.id, 'APPROVED')}
                  disabled={processingId === item.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium shadow-md shadow-emerald-600/20 transition-all"
                >
                  <Check className="w-3.5 h-3.5" /> Approve Credit
                </button>
                <button
                  onClick={() => handleDecision(item.id, 'REJECTED')}
                  disabled={processingId === item.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium shadow-md shadow-rose-600/20 transition-all"
                >
                  <X className="w-3.5 h-3.5" /> Reject Claim
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
