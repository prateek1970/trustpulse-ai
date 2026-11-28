import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, Sparkles, CheckCircle, Play, Square } from 'lucide-react';
import { api } from '../services/api';

export interface ParsedVoiceData {
  transcript: string;
  extractedAmount?: number;
  extractedMerchant?: string;
  inferredReasonCode?: string;
}

interface VoiceWidgetProps {
  onVoiceTranscript: (transcript: string, parsedData?: ParsedVoiceData) => void;
}

export const VoiceWidget: React.FC<VoiceWidgetProps> = ({ onVoiceTranscript }) => {
  const [isListening, setIsListening] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string>('Talk-N-Ops Voice Engine Initializing...');
  const [transcriptHistory, setTranscriptHistory] = useState<string[]>([
    "🎙️ TrustPulse Talk-N-Ops Voice Ready. Tap microphone to speak your transaction dispute."
  ]);

  const recognitionRef = useRef<any>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // 1. Check backend ElevenLabs session on load
    api.getVoiceSession()
      .then(res => {
        if (res.data?.mockMode) {
          setVoiceNotice('ElevenLabs Voice Bridge: Development / Local Simulation Active');
        } else {
          setVoiceNotice('ElevenLabs Conversational AI Voice Connected (Model: eleven_turbo_v2_5)');
        }
      })
      .catch(() => {
        setVoiceNotice('Local Talk-N-Ops Audio Synthesizer Active');
      });

    // 2. Initialize Web Speech Recognition if available
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-IN';

      recognition.onresult = async (event: any) => {
        const current = event.resultIndex;
        const transcript = event.results[current][0].transcript;
        if (event.results[current].isFinal) {
          setIsListening(false);
          await handleFinalTranscript(transcript);
        }
      };

      recognition.onerror = (_event: any) => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const handleFinalTranscript = async (transcript: string) => {
    setTranscriptHistory(prev => [
      ...prev,
      `🗣️ Customer Spoke: "${transcript}"`,
      `⚙️ Parsing dispute facts & mapping transaction...`
    ]);

    try {
      const parseRes = await api.parseVoiceStatement(transcript);
      if (parseRes.success && parseRes.data) {
        const parsed: ParsedVoiceData = {
          transcript,
          extractedAmount: parseRes.data.extractedAmount,
          extractedMerchant: parseRes.data.extractedMerchant,
          inferredReasonCode: parseRes.data.inferredReasonCode
        };

        setTranscriptHistory(prev => [
          ...prev,
          `✅ Mapped Reason Code: ${parseRes.data.inferredReasonCode} (Confidence: ${(parseRes.data.confidence * 100).toFixed(0)}%)`
        ]);

        onVoiceTranscript(transcript, parsed);
        return;
      }
    } catch {
      // Fallback
    }

    onVoiceTranscript(transcript);
  };

  const toggleMic = () => {
    if (!isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
          return;
        } catch {
          // Fall back to simulation if mic access blocked
        }
      }

      // Simulated conversational speech intake
      setIsListening(true);
      const simulatedPhrases = [
        "Listening to audio input via microphone...",
        "Voice captured: 'I was debited ₹1,499 from Electronics Hub for earbuds I never purchased.'",
        "Extracting intent: Reason=UNAUTHORIZED_TRANSACTION, Amount=₹1,499.00"
      ];

      simulatedPhrases.forEach((phrase, idx) => {
        setTimeout(() => {
          setTranscriptHistory(prev => [...prev, phrase]);
          if (idx === simulatedPhrases.length - 1) {
            setIsListening(false);
            handleFinalTranscript("I was debited ₹1,499 from Electronics Hub for earbuds I never purchased.");
          }
        }, (idx + 1) * 1100);
      });
    } else {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      setIsListening(false);
    }
  };

  // Play sample ElevenLabs AI greeting
  const playSampleAiResponse = async () => {
    if (isPlayingAudio) {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
      }
      window.speechSynthesis?.cancel();
      setIsPlayingAudio(false);
      return;
    }

    setIsPlayingAudio(true);
    const greetingText = "Hello! I am your TrustPulse AI dispute officer. Tell me what happened with your transaction, and I will investigate with the payment gateway.";

    try {
      const res = await api.synthesizeSpeech(greetingText);
      if (res.success && res.data?.audioBase64) {
        const audio = new Audio(`data:audio/mp3;base64,${res.data.audioBase64}`);
        currentAudioRef.current = audio;
        audio.onended = () => setIsPlayingAudio(false);
        await audio.play();
        return;
      }
    } catch {
      // Fallback
    }

    // Browser Speech Synthesis fallback
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(greetingText);
      utterance.rate = 1.0;
      utterance.onend = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    } else {
      setIsPlayingAudio(false);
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

        <div className="flex items-center gap-2">
          <button
            onClick={playSampleAiResponse}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
            title="Hear AI Agent Voice Response"
          >
            {isPlayingAudio ? (
              <>
                <Square className="w-3.5 h-3.5 text-red-400" /> Stop Audio
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-indigo-400" /> Hear AI Voice
              </>
            )}
          </button>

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
      </div>

      {/* Audio Wave Visualizer */}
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

      {/* Quick Test Voice Prompts */}
      <div className="flex items-center gap-2 mb-3 overflow-x-auto pb-1 text-xs">
        <span className="text-slate-400 shrink-0 font-medium">Quick Voice Samples:</span>
        <button
          onClick={() => handleFinalTranscript("I was debited ₹1,499 from Electronics Hub for earbuds I did not order.")}
          className="bg-slate-800/80 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-700/60 whitespace-nowrap"
        >
          ₹1,499 Unauthorized Debit
        </button>
        <button
          onClick={() => handleFinalTranscript("My payment of ₹2,100 failed at checkout but my bank account was debited.")}
          className="bg-slate-800/80 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-700/60 whitespace-nowrap"
        >
          ₹2,100 Failed but Debited
        </button>
        <button
          onClick={() => handleFinalTranscript("I was charged ₹7,850 for a luxury hotel suite booking I did not make.")}
          className="bg-slate-800/80 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-700/60 whitespace-nowrap"
        >
          ₹7,850 High-Value Dispute
        </button>
      </div>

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
