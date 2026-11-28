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
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-400" />
            Recent Cardholder Transactions (Paytm Staging)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Rule 7 & 8: Never trust client success. Every order is verified server-to-server.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold">
              <th className="pb-3 px-3">Order ID</th>
              <th className="pb-3 px-3">Merchant</th>
              <th className="pb-3 px-3">Amount</th>
              <th className="pb-3 px-3">Mode</th>
              <th className="pb-3 px-3">Backend Verification</th>
              <th className="pb-3 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-slate-200">
            {transactions.map((txn) => (
              <tr key={txn.orderId} className="hover:bg-slate-800/30 transition-colors">
                <td className="py-3 px-3 font-mono font-medium text-indigo-300">{txn.orderId}</td>
                <td className="py-3 px-3">{txn.merchantName}</td>
                <td className="py-3 px-3 font-semibold text-white">₹{txn.amount.toFixed(2)}</td>
                <td className="py-3 px-3 text-slate-400">{txn.paymentMode}</td>
                <td className="py-3 px-3">
                  {txn.verified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                      <CheckCircle2 className="w-3 h-3" /> S2S Verified
                    </span>
                  ) : (
                    <button
                      onClick={() => handleVerifyBackend(txn.orderId)}
                      disabled={verifyingId === txn.orderId}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium hover:bg-amber-500/20"
                    >
                      <RefreshCw className={`w-3 h-3 ${verifyingId === txn.orderId ? 'animate-spin' : ''}`} />
                      Verify on Paytm
                    </button>
                  )}
                </td>
                <td className="py-3 px-3 text-right">
                  <button
                    onClick={() => onSelectDispute(txn)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-600/20 text-rose-300 border border-rose-500/30 hover:bg-rose-600 hover:text-white transition-all font-medium text-xs shadow-sm"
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
