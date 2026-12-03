import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import { globalIpLimiter } from './middleware/rateLimitMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Set security-related HTTP headers
app.use(helmet());

// Restrict browser CORS to CLIENT_URL only and allow HttpOnly cookies
const allowedOrigin = process.env.CLIENT_URL;
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || (allowedOrigin && origin === allowedOrigin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

// Parse JSON request bodies and cookies
app.use(express.json());
app.use(cookieParser());

// Remove '$' and '.' keys from user input to prevent NoSQL injection
app.use(mongoSanitize());

// Root route showing API status and available endpoints
app.get('/', (_req, res) => {
  res.status(200).json({
    message: 'PulseWorks AI Backend API is running.',
    endpoints: ['/api/health', '/api/auth', '/api/users', '/api/tasks', '/api/ai'],
  });
});

// Apply IP-based fallback limiter across /api (protects unauthenticated endpoints too)
app.use('/api', globalIpLimiter);

// Simple health check route
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Mount resource routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/ai', aiRoutes);

// Catch unknown routes and handle all errors cleanly
app.use(notFound);
app.use(errorHandler);

export default app;
