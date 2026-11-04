import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import apiRouter from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ==========================================
// SECURITY MIDDLEWARE
// ==========================================
// Helmet helps secure Express apps by setting various HTTP headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allows loading uploaded images
  })
);

// Strict CORS limited to frontend client origin
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or Postman)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Blocked by CORS policy: Origin not allowed'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ==========================================
// BODY PARSING MIDDLEWARE
// ==========================================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files statically (avatars, certificates, portfolios)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ==========================================
// API ROUTES
// ==========================================
app.use('/api', apiRouter);

// Root route greeting
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Umurava API - Community Skilled Labor & Artisan Booking System (AUCA)',
    health: '/api/health',
    auth: '/api/auth',
  });
});

// ==========================================
// ERROR HANDLING MIDDLEWARE
// ==========================================
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
