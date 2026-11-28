import request from 'supertest';
import app from '../src/index';
import { VoiceService } from '../src/services/voice.service';

describe('Step 17: ElevenLabs Voice Integration Test Suite', () => {
  // 1. Session Endpoint
  it('GET /api/v1/voice/session - returns valid ephemeral session configuration', async () => {
    const res = await request(app).get('/api/v1/voice/session');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.websocketUrl).toBeDefined();
    expect(res.body.data.websocketUrl).toContain('elevenlabs.io');
    expect(res.body.data.agentId).toBeDefined();
  });

  it('GET /api/v1/voice/elevenlabs/session - legacy alias works identically', async () => {
    const res = await request(app).get('/api/v1/voice/elevenlabs/session');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.websocketUrl).toBeDefined();
  });

  // 2. Text-to-Speech (TTS) Voice Synthesis
  it('POST /api/v1/voice/synthesize - synthesizes spoken AI explanation', async () => {
    const res = await request(app)
      .post('/api/v1/voice/synthesize')
      .send({
        text: 'Your payment dispute for ₹1,499 has been auto-approved via Straight-Through Processing.'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.mimeType).toBeDefined();
    expect(res.body.data.voiceId).toBeDefined();
    expect(res.body.data.model).toContain('eleven_turbo');
  });

  it('POST /api/v1/voice/synthesize - returns 400 when text parameter is missing', async () => {
    const res = await request(app)
      .post('/api/v1/voice/synthesize')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  // 3. Voice Statement Entity Extraction & Intent Parsing
  it('POST /api/v1/voice/parse - extracts merchant, amount, and reason code from speech', async () => {
    const res = await request(app)
      .post('/api/v1/voice/parse')
      .send({
        statement: 'I was debited ₹1,499 from Electronics Hub unauthorized while I was asleep.'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.extractedAmount).toBe(1499);
    expect(res.body.data.extractedMerchant).toBe('Electronics Hub');
    expect(res.body.data.inferredReasonCode).toBe('UNAUTHORIZED_TRANSACTION');
    expect(res.body.data.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('POST /api/v1/voice/parse - correctly identifies duplicate charge claims', async () => {
    const res = await request(app)
      .post('/api/v1/voice/parse')
      .send({
        statement: 'I was charged twice for Rs. 450 on Cloud Music subscription.'
      });

    expect(res.status).toBe(200);
    expect(res.body.data.extractedAmount).toBe(450);
    expect(res.body.data.extractedMerchant).toBe('Cloud Music');
    expect(res.body.data.inferredReasonCode).toBe('DUPLICATE_CHARGE');
  });

  it('POST /api/v1/voice/parse - correctly identifies failed but debited payment claims', async () => {
    const res = await request(app)
      .post('/api/v1/voice/parse')
      .send({
        statement: 'My UPI transaction of 2100 failed at checkout but money was debited from bank.'
      });

    expect(res.status).toBe(200);
    expect(res.body.data.extractedAmount).toBe(2100);
    expect(res.body.data.inferredReasonCode).toBe('PAYMENT_FAILED_DEBITED');
  });

  // 4. VoiceService Unit Tests
  it('VoiceService.parseVoiceStatement - handles statements with no recognized merchant', () => {
    const parsed = VoiceService.parseVoiceStatement('I never received goods for ₹3,200');
    expect(parsed.extractedAmount).toBe(3200);
    expect(parsed.inferredReasonCode).toBe('GOODS_NOT_RECEIVED');
    expect(parsed.extractedMerchant).toBeUndefined();
  });
});
