import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/auth.js';
import activityRoutes from './routes/activities.js';
import insightsRoutes from './routes/insights.js';
import goalsRoutes from './routes/goals.js';
import { EMISSION_FACTORS } from './lib/emissionFactors.js';

const app = express();
const PORT = process.env.PORT || 4000;
const isProd = process.env.NODE_ENV === 'production';

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));

// Tiered rate limiting: stricter on auth endpoints to slow credential stuffing.
const generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

app.use('/api', generalLimiter);
app.use('/api/auth', authLimiter);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/meta/emission-factors', (req, res) => {
  res.json(EMISSION_FACTORS);
});

app.use('/api/auth', authRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/goals', goalsRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Centralized error handler — never leak stack traces in production.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (!isProd) {
    // eslint-disable-next-line no-console
    console.error(err);
  }
  const status = err.status || 500;
  res.status(status).json({
    error: isProd ? 'Internal server error' : err.message,
  });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Ledger API listening on port ${PORT} (${isProd ? 'production' : 'development'})`);
});

export default app;
