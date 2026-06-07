require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const placesRoutes = require('./routes/places');
const profileRoutes = require('./routes/profile');

// ── Validate required env vars ────────────────────────────────────────────────

const required = ['MONGODB_URI', 'JWT_SECRET', 'SENDGRID_API_KEY', 'SENDGRID_FROM_EMAIL'];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

// ── MongoDB connection ─────────────────────────────────────────────────────────

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });

// ── Express app ───────────────────────────────────────────────────────────────

const app = express();
const PORT = process.env.PORT || 3000;

// CORS — allow configured frontend origins + localhost dev
const allowedOrigins = [
  ...(process.env.FRONTEND_URLS || '').split(',').map((s) => s.trim()).filter(Boolean),
  'http://localhost:5173',
  'http://localhost:4173',
];

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow server-to-server (no origin) and configured origins
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: origin "${origin}" not allowed`), false);
    },
    credentials: true,
  })
);

app.use(helmet());
app.use(express.json({ limit: '10kb' }));

// Global rate limit — 200 req / 15 min per IP
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// ── Routes ────────────────────────────────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/places', placesRoutes);
app.use('/api/profile', profileRoutes);

app.get('/health', (_req, res) =>
  res.json({ status: 'ok', service: 'PlaceID backend', timestamp: new Date().toISOString() })
);

// 404 catch-all
app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));

// Error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error.' });
});

// ── Start ─────────────────────────────────────────────────────────────────────

app.listen(PORT, () => console.log(`PlaceID backend running on port ${PORT}`));
