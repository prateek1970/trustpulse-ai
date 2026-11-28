import { config } from '../config/env';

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
      // In development/test mode without API key, return a mock session config
      return {
        mockMode: true,
        agentId: agentId || 'agent_talk_n_ops_demo',
        websocketUrl: 'wss://api.elevenlabs.io/v1/convai/conversation?token=mock_session_token',
        notice: 'ElevenLabs API key not configured. Operating in development mock audio mode.'
      };
    }

    try {
      // Official ElevenLabs endpoint for single-use conversation link token
      const response = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${agentId}`, {
        method: 'GET',
        headers: {
          'xi-api-key': apiKey
        }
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
      console.warn('ElevenLabs session generation fallback:', error.message);
      return {
        mockMode: true,
        agentId: agentId || 'agent_talk_n_ops_demo',
        websocketUrl: 'wss://api.elevenlabs.io/v1/convai/conversation?token=mock_session_token',
        notice: `Fallback mode active: ${error.message}`
      };
    }
  }
}
