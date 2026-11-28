import dotenv from 'dotenv';
import path from 'path';

// Load .env from root or local directory
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',

  databaseUrl: process.env.DATABASE_URL || 'postgresql://trustpulse:trustpulse_secret@localhost:5432/trustpulse_db',
  
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_jwt_key_trustpulse_2026',
  jwtExpiry: process.env.JWT_EXPIRY || '7d',

  // Paytm Payment Gateway (Staging)
  paytm: {
    environment: process.env.PAYTM_ENV || process.env.PAYTM_ENVIRONMENT || 'STAGING',
    mid: process.env.PAYTM_MID || 'YOUR_PAYTM_STAGE_MERCHANT_ID',
    merchantKey: process.env.PAYTM_MERCHANT_KEY || 'YOUR_PAYTM_STAGE_MERCHANT_KEY',
    website: process.env.PAYTM_WEBSITE || 'WEBSTAGING',
    channelId: process.env.PAYTM_CHANNEL_ID || 'WEB',
    industryTypeId: process.env.PAYTM_INDUSTRY_TYPE_ID || 'Retail',
    callbackUrl: process.env.PAYTM_CALLBACK_URL || 'http://localhost:5001/api/v1/payments/paytm/callback',
    statusApiUrl: 'https://securegw-stage.paytm.in/v3/order/status',
    initiateApiUrl: 'https://securegw-stage.paytm.in/theia/api/v1/initiateTransaction'
  },

  // ElevenLabs Conversational Voice AI
  elevenLabs: {
    apiKey: process.env.ELEVENLABS_API_KEY || '',
    agentId: process.env.ELEVENLABS_AGENT_ID || '',
    defaultVoiceId: process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM' // Rachel voice
  },

  // Nasiko Agent Runtime
  nasiko: {
    serverUrl: process.env.NASIKO_BASE_URL || process.env.NASIKO_SERVER_URL || 'http://localhost:8080',
    agentToken: process.env.NASIKO_API_KEY || process.env.NASIKO_AGENT_TOKEN || '',
    openaiBaseUrl: process.env.OPENAI_BASE_URL || 'http://localhost:8080/v1'
  },

  // Dispute Policies
  thresholds: {
    autoResolutionMaxAmountINR: parseFloat(process.env.AUTO_RESOLUTION_MAX_AMOUNT_INR || '5000.00'),
    riskScoreSTPThreshold: parseFloat(process.env.RISK_SCORE_STP_THRESHOLD || '25.0')
  }
};
