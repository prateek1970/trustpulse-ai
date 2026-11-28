import { Router } from 'express';
import { VoiceController } from '../controllers/voice.controller';

const router = Router();

router.get('/elevenlabs/session', VoiceController.getSession);

export default router;
