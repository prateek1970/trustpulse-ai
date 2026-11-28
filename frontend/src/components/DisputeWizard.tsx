import React, { useState, useEffect } from 'react';
import { X, Send, Bot, ShieldCheck, AlertCircle, Loader2, Volume2, Square } from 'lucide-react';
import { api } from '../services/api';
import { Transaction } from './TransactionsTable';

interface DisputeWizardProps {
  selectedTxn: Transaction | null;
  voiceTranscript?: string;
  onClose: () => void;
  onDisputeCreated: () => void;
}

export const DisputeWizard: React.FC<DisputeWizardProps> = ({
  selectedTxn,
  voiceTranscript,
  onClose,
  onDisputeCreated
}) => {
  if (!selectedTxn) return null;

  const [reasonCode, setReasonCode] = useState('UNAUTHORIZED_TRANSACTION');
  const [statement, setStatement] = useState(
    voiceTranscript || 'Card was in my possession, but unauthorized transaction occurred.'
  );
  const [submitting, setSubmitting] = useState(false);
  const [activeStep, setActiveStep] = useState<string | null>(null);
  const [resolutionVerdict, setResolutionVerdict] = useState<any>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (voiceTranscript) {
      setStatement(voiceTranscript);
    }
  }, [voiceTranscript]);

  const handleSpeakVerdict = async (textToSpeak: string) => {
    if (isPlayingAudio) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      window.speechSynthesis?.cancel();
      setIsPlayingAudio(false);
      return;
    }

    setIsPlayingAudio(true);
    try {
      const res = await api.synthesizeSpeech(textToSpeak);
      if (res.success && res.data?.audioBase64) {
        const audio = new Audio(`data:audio/mp3;base64,${res.data.audioBase64}`);
        audioRef.current = audio;
        audio.onended = () => setIsPlayingAudio(false);
        await audio.play();
        return;
      }
    } catch {
      // Fallback
    }

    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.onend = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    } else {
      setIsPlayingAudio(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      setActiveStep('1. trustpulse-agent: Ingesting claim & voice transcript...');
      await new Promise(r => setTimeout(r, 800));

      setActiveStep('2. trustpulse-agent: Inspecting verified Paytm payment telemetry & 3DS logs...');
      await new Promise(r => setTimeout(r, 1000));

      setActiveStep('3. trustpulse-agent: Computing fraud risk score & ledger match...');
      await new Promise(r => setTimeout(r, 900));

      setActiveStep('4. trustpulse-agent: Arbitrating Straight-Through-Processing policy limits...');

      const res = await api.createDispute({
        orderId: selectedTxn.orderId,
        reasonCode,
        claimedAmount: selectedTxn.amount,
        customerStatement: statement
      });

      if (res.success && res.data) {
        // Step 6 & 7: Trigger Nasiko Payment Investigator Agent to investigate verified facts
        const invRes = await api.investigateDispute(res.data.disputeId);
        if (invRes.success && invRes.data) {
          setResolutionVerdict(invRes.data);
        } else {
          setResolutionVerdict(res.data);
        }
        onDisputeCreated();
      }
    } catch (err: any) {
      alert(`Error creating dispute: ${err.message}`);
    } finally {
      setSubmitting(false);
      setActiveStep(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors p-1"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
          <Bot className="w-5 h-5 text-indigo-400" />
          File Transaction Dispute
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Autonomous investigation &amp; resolution coordinated via Nasiko A2A.
        </p>

        {resolutionVerdict ? (
          <div className="space-y-4 py-4">
            <div className={`p-4 rounded-xl border ${
              resolutionVerdict.status === 'AUTO_RESOLVED' 
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}>
              <div className="flex items-center gap-2 font-bold text-sm mb-1">
                {resolutionVerdict.status === 'AUTO_RESOLVED' ? (
                  <>
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    Auto-Approved via Straight-Through Processing (STP)
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-5 h-5 text-amber-400" />
                    Escalated for Human-in-the-Loop Review
                  </>
                )}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed mb-3">
                {resolutionVerdict.resolution_summary || resolutionVerdict.explanation || 'Your dispute has been processed by trustpulse-agent on Nasiko.'}
              </p>

              <button
                type="button"
                onClick={() => handleSpeakVerdict(resolutionVerdict.resolution_summary || resolutionVerdict.explanation || 'Investigation completed.')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 transition-colors"
              >
                {isPlayingAudio ? (
                  <>
                    <Square className="w-3.5 h-3.5 text-red-400" /> Stop Spoken Verdict
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-indigo-400" /> Listen to AI Verdict (ElevenLabs Voice)
                  </>
                )}
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-lg transition-all"
            >
              Done & Return to Dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 text-xs">
              <div className="flex justify-between text-slate-400 mb-1">
                <span>Order ID: <strong className="text-white font-mono">{selectedTxn.orderId}</strong></span>
                <span>Amount: <strong className="text-white">₹{selectedTxn.amount.toFixed(2)}</strong></span>
              </div>
              <div className="text-slate-400">
                Merchant: <strong className="text-white">{selectedTxn.merchantName}</strong>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Dispute Reason</label>
              <select
                value={reasonCode}
                onChange={e => setReasonCode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="UNAUTHORIZED_TRANSACTION">Unauthorized / Suspected Fraud</option>
                <option value="MERCHANDISE_NOT_RECEIVED">Merchandise or Service Not Delivered</option>
                <option value="DUPLICATE_DEBIT">Duplicate Settlement Debit</option>
                <option value="INCORRECT_AMOUNT">Incorrect Transaction Amount</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Cardholder Narrative (Voice or Text)</label>
              <textarea
                rows={3}
                value={statement}
                onChange={e => setStatement(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none font-sans"
              />
            </div>

            {activeStep && (
              <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-indigo-300 text-xs flex items-center gap-2 animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin shrink-0 text-indigo-400" />
                <span>{activeStep}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Orchestrating trustpulse-agent...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Launch Investigation via Nasiko
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
