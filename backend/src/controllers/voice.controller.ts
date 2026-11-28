import { Request, Response, NextFunction } from 'express';
import { VoiceService } from '../services/voice.service';

export class VoiceController {
  /**
   * GET /api/v1/voice/session
   * GET /api/v1/voice/elevenlabs/session
   */
  public static async getSession(_req: Request, res: Response, next: NextFunction) {
    try {
      const session = await VoiceService.getEphemeralSessionToken();
      return res.status(200).json({ success: true, data: session });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/voice/synthesize
   * Converts text (such as AI investigation verdicts & findings) into spoken audio via ElevenLabs
   */
  public static async synthesize(req: Request, res: Response, next: NextFunction) {
    try {
      const { text, voiceId } = req.body;
      if (!text || typeof text !== 'string') {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Field "text" is required for voice synthesis' }
        });
      }

      const result = await VoiceService.synthesizeSpeech(text, voiceId);
      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/voice/parse
   * Parses customer voice transcripts to extract merchant, amount, and dispute reason code
   */
  public static async parseStatement(req: Request, res: Response, next: NextFunction) {
    try {
      const { statement } = req.body;
      if (!statement || typeof statement !== 'string') {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Field "statement" is required' }
        });
      }

      const parsed = VoiceService.parseVoiceStatement(statement);
      return res.status(200).json({ success: true, data: parsed });
    } catch (error) {
      next(error);
    }
  }
}
