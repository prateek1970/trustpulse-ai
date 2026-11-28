import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { VoiceWidget } from './components/VoiceWidget';
import { TransactionsTable, Transaction } from './components/TransactionsTable';
import { DisputeWizard } from './components/DisputeWizard';
import { HitlCockpit } from './components/HitlCockpit';

export default function App() {
  const [activeTab, setActiveTab] = useState<'cardholder' | 'ops'>('cardholder');
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState<string>('');

  const handleVoiceTranscript = (transcript: string) => {
    setVoiceTranscript(transcript);
    // Auto-select the first transaction for immediate voice dispute filing
    setSelectedTxn({
      orderId: 'ORD_PTM_20261128_01',
      amount: 1499.00,
      merchantName: 'Electronics Hub Staging',
      paymentMode: 'UPI',
      status: 'TXN_SUCCESS',
      verified: true,
      transactedAt: 'Today, 11:42 AM'
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {activeTab === 'cardholder' ? (
          <>
            <VoiceWidget onVoiceTranscript={handleVoiceTranscript} />
            <TransactionsTable onSelectDispute={txn => setSelectedTxn(txn)} />
          </>
        ) : (
          <HitlCockpit />
        )}

        {selectedTxn && (
          <DisputeWizard
            selectedTxn={selectedTxn}
            voiceTranscript={voiceTranscript}
            onClose={() => {
              setSelectedTxn(null);
              setVoiceTranscript('');
            }}
            onDisputeCreated={() => {
              console.log('Dispute created successfully!');
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-900 py-4 text-center text-xs text-slate-500">
        TrustPulse AI &bull; Built for TALK-N-OPS AI Buildathon &bull; Powered by Nasiko, ElevenLabs &amp; Paytm Staging
      </footer>
    </div>
  );
}
