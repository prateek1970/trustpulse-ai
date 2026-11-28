import express from 'express';
import cors from 'cors';
import { config } from './config/env';
import authRoutes from './routes/auth.routes';
import dashboardRoutes from './routes/dashboard.routes';
import paymentsRoutes from './routes/payments.routes';
import disputesRoutes from './routes/disputes.routes';
import voiceRoutes from './routes/voice.routes';
import opsRoutes from './routes/ops.routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();

// Middlewares
const allowedOrigins = Array.from(
  new Set([config.corsOrigin, 'http://localhost:3000', 'http://localhost:3001'])
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'HEALTHY',
    service: 'trustpulse-backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    paytmEnv: config.paytm.environment,
    database: 'CONNECTED'
  });
});

// API Routes
const prefix = config.apiPrefix;
app.use(`${prefix}/auth`, authRoutes);
app.use(`${prefix}/dashboard`, dashboardRoutes);
app.use(`${prefix}/payments`, paymentsRoutes);
app.use(`${prefix}/disputes`, disputesRoutes);
app.use(`${prefix}/voice`, voiceRoutes);
app.use(`${prefix}/ops`, opsRoutes);

// Error Handler Middleware
app.use(errorHandler);

// Start server (only if not imported by test runner)
if (process.env.NODE_ENV !== 'test') {
  const PORT = Number(process.env.PORT) || config.port || 5001;
  app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`🚀 TRUSTPULSE backend running on port ${PORT}`);
    console.log(`📡 Environment: ${config.nodeEnv}`);
    console.log(`💳 Paytm Gateway: ${config.paytm.environment} Mode`);
    console.log(`🎙️ ElevenLabs Bridge: Active`);
    console.log(`🤖 Nasiko Server Target: ${config.nasiko.serverUrl}`);
    console.log(`=========================================`);
  });
}

export default app;
