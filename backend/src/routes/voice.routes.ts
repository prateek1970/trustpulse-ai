import { Router } from 'express';
import { VoiceController } from '../controllers/voice.controller';

const router = Router();

// Ephemeral signed session for ElevenLabs Conversational WebSocket
router.get('/session', VoiceController.getSession);
router.get('/elevenlabs/session', VoiceController.getSession);

// Text-to-Speech synthesis for spoken AI agent responses
router.post('/synthesize', VoiceController.synthesize);

// Speech intent & entity parser for customer spoken statements
router.post('/parse', VoiceController.parseStatement);

export default router;
