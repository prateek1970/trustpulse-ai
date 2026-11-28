import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { VoiceWidget } from './components/VoiceWidget';
import { TransactionsTable, Transaction } from './components/TransactionsTable';
import { DisputeWizard } from './components/DisputeWizard';
import { HitlCockpit } from './components/HitlCockpit';
import { AboutPage } from './components/AboutPage';

export default function App() {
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
    <div className="min-h-screen bg-[#F5F2EA] text-[#292B2B] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        <Routes>
          <Route path="/" element={<AboutPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route
            path="/portal"
            element={
              <>
                <VoiceWidget onVoiceTranscript={handleVoiceTranscript} />
                <TransactionsTable onSelectDispute={txn => setSelectedTxn(txn)} />
              </>
            }
          />
          <Route path="/ops" element={<HitlCockpit />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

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

      <footer className="border-t border-[#A6ABA3] bg-[#D4CA99]/50 py-4 text-center text-xs text-[#292B2B]/80">
        TrustPulse AI &bull; Built for TALK-N-OPS AI Buildathon &bull; Powered by Nasiko, ElevenLabs &amp; Paytm Staging
      </footer>
    </div>
  );
}
