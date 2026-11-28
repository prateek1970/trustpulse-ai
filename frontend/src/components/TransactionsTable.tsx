import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, RefreshCw, ShieldAlert, CreditCard } from 'lucide-react';
import { api } from '../services/api';

export interface Transaction {
  orderId: string;
  amount: number;
  merchantName: string;
  paymentMode: string;
  status: 'PENDING' | 'TXN_SUCCESS' | 'TXN_FAILURE';
  verified: boolean;
  transactedAt: string;
}

interface TransactionsTableProps {
  onSelectDispute: (txn: Transaction) => void;
}

export const TransactionsTable: React.FC<TransactionsTableProps> = ({ onSelectDispute }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([
    {
      orderId: 'ORD_PTM_20261128_01',
      amount: 1499.00,
      merchantName: 'Electronics Hub Staging',
      paymentMode: 'UPI',
      status: 'TXN_SUCCESS',
      verified: true,
      transactedAt: 'Today, 11:42 AM'
    },
    {
      orderId: 'ORD_PTM_20261128_02',
      amount: 7850.00,
      merchantName: 'Luxury Travel Desk',
      paymentMode: 'Credit Card',
      status: 'TXN_SUCCESS',
      verified: true,
      transactedAt: 'Yesterday, 04:15 PM'
    },
    {
      orderId: 'ORD_PTM_20261128_03',
      amount: 450.00,
      merchantName: 'Cloud Music Subscriptions',
      paymentMode: 'UPI',
      status: 'TXN_SUCCESS',
      verified: true,
      transactedAt: '25 Nov 2026'
    }
  ]);

  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const handleVerifyBackend = async (orderId: string) => {
    setVerifyingId(orderId);
    try {
      const res = await api.verifyPayment(orderId);
      if (res.success && res.data) {
        setTransactions(prev => prev.map(t => 
          t.orderId === orderId 
            ? { ...t, verified: res.data.verified, status: res.data.status } 
            : t
        ));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#A6ABA3] rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-bold text-[#292B2B] flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#257A95]" />
            Recent Cardholder Transactions (Paytm Staging)
          </h2>
          <p className="text-xs text-[#292B2B]/70 mt-0.5">
            Rule 7 & 8: Never trust client success. Every order is verified server-to-server.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#A6ABA3]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#A6ABA3] bg-[#D4CA99]/55 text-[#292B2B] font-semibold">
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4">Merchant</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Mode</th>
              <th className="py-3 px-4">Backend Verification</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#A6ABA3]/60 text-[#292B2B]">
            {transactions.map((txn) => (
              <tr key={txn.orderId} className="hover:bg-[#D3A6B3]/20 transition-colors">
                <td className="py-3 px-4 font-mono font-semibold text-[#257A95]">{txn.orderId}</td>
                <td className="py-3 px-4">{txn.merchantName}</td>
                <td className="py-3 px-4 font-bold text-[#292B2B]">₹{txn.amount.toFixed(2)}</td>
                <td className="py-3 px-4 text-[#292B2B]/75">{txn.paymentMode}</td>
                <td className="py-3 px-4">
                  {txn.verified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D3A6B3]/45 text-[#292B2B] border border-[#D3A6B3] font-medium">
                      <CheckCircle2 className="w-3 h-3 text-[#257A95]" /> S2S Verified
                    </span>
                  ) : (
                    <button
                      onClick={() => handleVerifyBackend(txn.orderId)}
                      disabled={verifyingId === txn.orderId}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D4CA99] text-[#292B2B] border border-[#A6ABA3] font-medium hover:bg-[#D4CA99]/80 transition-colors"
                    >
                      <RefreshCw className={`w-3 h-3 text-[#257A95] ${verifyingId === txn.orderId ? 'animate-spin' : ''}`} />
                      Verify on Paytm
                    </button>
                  )}
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => onSelectDispute(txn)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B52B20] hover:bg-[#962219] text-white transition-all font-medium text-xs shadow-sm"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> File Dispute
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
