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
    <div className="bg-[#FFFFFF] border border-[#A6ABA3] rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-base font-bold text-[#292B2B] flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#257A95]" />
            Human-in-the-Loop (HITL) Operations Review Queue
          </h2>
          <p className="text-xs text-[#292B2B]/70 mt-0.5">
            Claims exceeding STP limits or flagged with high risk scores requiring analyst sign-off.
          </p>
        </div>

        <button
          onClick={fetchQueue}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#257A95] hover:bg-[#185D73] text-white text-xs font-medium transition-colors shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Queue
        </button>
      </div>

      {queue.length === 0 ? (
        <div className="py-12 text-center text-[#292B2B]/75 text-xs bg-[#D4CA99]/35 border border-dashed border-[#A6ABA3] rounded-xl">
          <ShieldAlert className="w-8 h-8 text-[#919193] mx-auto mb-2" />
          No disputes currently pending Human-in-the-Loop review. All low-risk claims auto-resolved via STP!
        </div>
      ) : (
        <div className="space-y-3">
          {queue.map(item => (
            <div
              key={item.id}
              className="bg-[#F5F2EA] border border-[#A6ABA3] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#257A95]">{item.order_id}</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#D3A6B3] text-[#292B2B] font-semibold">
                    Risk Score: {item.risk_score || '38'}/100
                  </span>
                  <span className="text-xs font-bold text-[#292B2B]">₹{parseFloat(item.claimed_amount).toFixed(2)}</span>
                </div>
                <p className="text-xs text-[#292B2B]">{item.customer_statement}</p>
                <p className="text-[11px] text-[#292B2B]/70 italic">Merchant: {item.merchant_name} | Reason: {item.reason_code}</p>
              </div>

              <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
                <button
                  onClick={() => handleDecision(item.id, 'APPROVED')}
                  disabled={processingId === item.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#257A95] hover:bg-[#185D73] text-white text-xs font-medium shadow-sm transition-all"
                >
                  <Check className="w-3.5 h-3.5" /> Approve Credit
                </button>
                <button
                  onClick={() => handleDecision(item.id, 'REJECTED')}
                  disabled={processingId === item.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B52B20] hover:bg-[#962219] text-white text-xs font-medium shadow-sm transition-all"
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
