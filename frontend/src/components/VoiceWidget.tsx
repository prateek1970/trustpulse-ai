import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, Sparkles, CheckCircle } from 'lucide-react';
import { api } from '../services/api';

interface VoiceWidgetProps {
  onVoiceTranscript: (transcript: string) => void;
}

export const VoiceWidget: React.FC<VoiceWidgetProps> = ({ onVoiceTranscript }) => {
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string>('Talk-N-Ops Voice Ready');
  const [transcriptHistory, setTranscriptHistory] = useState<string[]>([
    "Hey! I am TrustPulse Voice. Speak or tap to file a dispute hands-free."
  ]);

  useEffect(() => {
    // Check backend ElevenLabs session on load
    api.getVoiceSession().then(res => {
      if (res.data?.mockMode) {
        setVoiceNotice('Talk-N-Ops: Voice simulation ready (ElevenLabs ephemeral bridge)');
      } else {
        setVoiceNotice('Talk-N-Ops: ElevenLabs Conversational Voice connected');
      }
    }).catch(() => {
      setVoiceNotice('Talk-N-Ops: Local voice bridge active');
    });
  }, []);

  const toggleMic = () => {
    if (!isListening) {
      setIsListening(true);
      // Simulate real-time conversational streaming intake
      const samplePhases = [
        "Listening to audio input via microphone...",
        "Cardholder voice detected: 'I did not authorize the ₹1,499 debit from Electronics Hub.'",
        "Synthesizing Customer Agent prompt and mapping dispute reason code: UNAUTHORIZED_TRANSACTION"
      ];

      samplePhases.forEach((phase, idx) => {
        setTimeout(() => {
          setTranscriptHistory(prev => [...prev, phase]);
          if (idx === samplePhases.length - 1) {
            setIsListening(false);
            onVoiceTranscript("I did not authorize the ₹1,499 debit from Electronics Hub. Card was in my possession.");
          }
        }, (idx + 1) * 1200);
      });
    } else {
      setIsListening(false);
    }
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl ${isListening ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-indigo-500/10 text-indigo-400'}`}>
            <Volume2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
              Talk-N-Ops Voice Agent
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            </h3>
            <p className="text-xs text-slate-400">{voiceNotice}</p>
          </div>
        </div>

        <button
          onClick={toggleMic}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-lg ${
            isListening
              ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-500/25 ring-2 ring-red-400/50'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/25'
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4" /> Stop Speaking
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" /> Tap to Speak
            </>
          )}
        </button>
      </div>

      {/* Audio Wave Visualizer Simulation */}
      {isListening && (
        <div className="flex items-center justify-center gap-1.5 py-3 mb-3">
          {[40, 75, 95, 60, 30, 85, 50, 90, 45, 65].map((height, i) => (
            <div
              key={i}
              className="w-1.5 bg-indigo-500 rounded-full animate-bounce"
              style={{
                height: `${height}%`,
                animationDelay: `${i * 80}ms`,
                minHeight: '12px'
              }}
            />
          ))}
        </div>
      )}

      {/* Transcript Log Container */}
      <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-3 max-h-36 overflow-y-auto space-y-1.5 font-mono text-xs text-slate-300">
        {transcriptHistory.map((line, idx) => (
          <div key={idx} className="flex items-start gap-2">
            <CheckCircle className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
            <span>{line}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
