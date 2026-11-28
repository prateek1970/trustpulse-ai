import { config } from '../config/env';

export interface VoiceSynthesisResult {
  audioBase64?: string;
  mimeType: string;
  voiceId: string;
  model: string;
  durationEstimateSeconds?: number;
  simulated: boolean;
  notice?: string;
}

export interface VoiceParsedIntent {
  rawStatement: string;
  extractedAmount?: number;
  extractedMerchant?: string;
  inferredReasonCode: string;
  confidence: number;
}

/**
 * Service to handle ElevenLabs Voice interactions for Talk-N-Ops
 */
export class VoiceService {
  /**
   * Generates a short-lived authenticated session for the frontend Web Audio WebSocket
   * This ensures the ELEVENLABS_API_KEY is NEVER exposed to client browsers.
   */
  public static async getEphemeralSessionToken() {
    const { apiKey, agentId } = config.elevenLabs;

    if (!apiKey) {
      return {
        mockMode: true,
        agentId: agentId || 'agent_talk_n_ops_demo',
        websocketUrl: 'wss://api.elevenlabs.io/v1/convai/conversation?token=mock_session_token',
        notice: 'ElevenLabs API key not configured. Operating in development mock audio mode.'
      };
    }

    try {
      const response = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${agentId}`, {
        method: 'GET',
        headers: {
          'xi-api-key': apiKey
        },
        signal: AbortSignal.timeout(3500)
      });

      if (!response.ok) {
        throw new Error(`ElevenLabs error: ${response.statusText}`);
      }

      const data = await response.json() as { signed_url: string };

      return {
        mockMode: false,
        agentId,
        websocketUrl: data.signed_url
      };
    } catch (error: any) {
      console.warn('[ElevenLabs Session Fallback]:', error.message);
      return {
        mockMode: true,
        agentId: agentId || 'agent_talk_n_ops_demo',
        websocketUrl: 'wss://api.elevenlabs.io/v1/convai/conversation?token=mock_session_token',
        notice: `Fallback mode active: ${error.message}`
      };
    }
  }

  /**
   * Synthesize Spoken AI response using ElevenLabs Text-to-Speech (TTS) API
   * Used to speak investigation findings, explanations, and decisions to customers.
   */
  public static async synthesizeSpeech(text: string, voiceId?: string): Promise<VoiceSynthesisResult> {
    const { apiKey, defaultVoiceId } = config.elevenLabs;
    const targetVoiceId = voiceId || defaultVoiceId;

    if (!apiKey) {
      // In development/test mode without API key, return a simulated voice response
      return {
        mimeType: 'audio/mp3',
        voiceId: targetVoiceId,
        model: 'eleven_turbo_v2_5_simulated',
        simulated: true,
        notice: 'ElevenLabs API key not configured. Frontend will use browser Web Speech Synthesis.'
      };
    }

    try {
      const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${targetVoiceId}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': apiKey,
          'Accept': 'audio/mpeg'
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_turbo_v2_5',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.8,
            style: 0.0,
            use_speaker_boost: true
          }
        }),
        signal: AbortSignal.timeout(6000)
      });

      if (!response.ok) {
        throw new Error(`ElevenLabs TTS failed: ${response.status} ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuffer).toString('base64');

      return {
        audioBase64: base64Audio,
        mimeType: 'audio/mpeg',
        voiceId: targetVoiceId,
        model: 'eleven_turbo_v2_5',
        simulated: false
      };
    } catch (err: any) {
      console.warn('[ElevenLabs TTS Fallback]:', err.message);
      return {
        mimeType: 'audio/mp3',
        voiceId: targetVoiceId,
        model: 'eleven_turbo_v2_5_fallback',
        simulated: true,
        notice: `Fallback mode active: ${err.message}`
      };
    }
  }

  /**
   * Intelligently parses customer voice statements to extract dispute parameters
   */
  public static parseVoiceStatement(statement: string): VoiceParsedIntent {
    const text = statement.trim();
    const lower = text.toLowerCase();

    // 1. Extract Amount
    let extractedAmount: number | undefined;
    const amountMatch = text.match(/(?:₹|rs\.?|inr|rupees)\s*([0-9,]+(?:\.[0-9]{2})?)/i) ||
                        text.match(/([0-9,]+(?:\.[0-9]{2})?)\s*(?:rupees|inr)/i) ||
                        text.match(/(?:amount|transaction of|debited|charged|for)\s*(?:₹|rs\.?)?\s*([0-9,]+(?:\.[0-9]{2})?)/i) ||
                        text.match(/\b([0-9]{3,6}(?:\.[0-9]{2})?)\b/);
    if (amountMatch) {
      extractedAmount = parseFloat(amountMatch[1].replace(/,/g, ''));
    }

    // 2. Extract Merchant Name
    let extractedMerchant: string | undefined;
    const merchantKeywords = ['electronics hub', 'luxury travel', 'cloud music', 'quickmart'];
    for (const kw of merchantKeywords) {
      if (lower.includes(kw)) {
        extractedMerchant = kw.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        break;
      }
    }

    // 3. Infer Dispute Reason Code
    let inferredReasonCode = 'GENERAL_DISPUTE';
    let confidence = 0.80;

    if (lower.includes('unauthorized') || lower.includes('did not make') || lower.includes('did not authorize') || lower.includes('stolen') || lower.includes('fraud')) {
      inferredReasonCode = 'UNAUTHORIZED_TRANSACTION';
      confidence = 0.95;
    } else if (lower.includes('twice') || lower.includes('duplicate') || lower.includes('two times') || lower.includes('double')) {
      inferredReasonCode = 'DUPLICATE_CHARGE';
      confidence = 0.94;
    } else if (lower.includes('failed') || lower.includes('debited') || lower.includes('declined') || lower.includes('cut from account')) {
      inferredReasonCode = 'PAYMENT_FAILED_DEBITED';
      confidence = 0.93;
    } else if (lower.includes('not received') || lower.includes('never received') || lower.includes('never delivered') || lower.includes('did not get') || lower.includes('goods')) {
      inferredReasonCode = 'GOODS_NOT_RECEIVED';
      confidence = 0.92;
    } else if (lower.includes('wrong amount') || lower.includes('overcharged') || lower.includes('extra charged')) {
      inferredReasonCode = 'INCORRECT_AMOUNT';
      confidence = 0.90;
    }

    return {
      rawStatement: statement,
      extractedAmount,
      extractedMerchant,
      inferredReasonCode,
      confidence
    };
  }
}
