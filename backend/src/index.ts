import express from 'express';
import cors from 'cors';
import { config } from './config/env';
import paymentsRoutes from './routes/payments.routes';
import disputesRoutes from './routes/disputes.routes';
import voiceRoutes from './routes/voice.routes';
import opsRoutes from './routes/ops.routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();

// Middlewares
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'HEALTHY',
    service: 'trustpulse-backend',
    timestamp: new Date().toISOString(),
    paytmEnv: config.paytm.environment
  });
});

// API Routes
const prefix = config.apiPrefix;
app.use(`${prefix}/payments`, paymentsRoutes);
app.use(`${prefix}/disputes`, disputesRoutes);
app.use(`${prefix}/voice`, voiceRoutes);
app.use(`${prefix}/ops`, opsRoutes);

// Error Handler
app.use(errorHandler);

// Start server
app.listen(config.port, () => {
  console.log(`=========================================`);
  console.log(`🚀 TRUSTPULSE AI Backend Running on Port ${config.port}`);
  console.log(`📡 Environment: ${config.nodeEnv}`);
  console.log(`💳 Paytm Gateway: ${config.paytm.environment} Mode`);
  console.log(`🎙️ ElevenLabs Bridge: Active`);
  console.log(`🤖 Nasiko Server Target: ${config.nasiko.serverUrl}`);
  console.log(`=========================================`);
});

export default app;
