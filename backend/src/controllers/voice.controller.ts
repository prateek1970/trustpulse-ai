import { Request, Response, NextFunction } from 'express';
import { VoiceService } from '../services/voice.service';

export class VoiceController {
  /**
   * GET /api/v1/voice/elevenlabs/session
   */
  public static async getSession(req: Request, res: Response, next: NextFunction) {
    try {
      const session = await VoiceService.getEphemeralSessionToken();
      return res.status(200).json({ success: true, data: session });
    } catch (error) {
      next(error);
    }
  }
}
