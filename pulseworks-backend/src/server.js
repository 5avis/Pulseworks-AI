import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cors from 'cors';
import mongoSanitize from 'express-mongo-sanitize';

import userRoutes from './routes/userRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Set security-related HTTP headers
app.use(helmet());

// Allow browser requests only from the frontend URL configured in .env
const allowedOrigin = process.env.CLIENT_URL;
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || (allowedOrigin && origin === allowedOrigin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// Remove '$' and '.' keys from user input to prevent NoSQL injection
app.use(mongoSanitize());

// Root route showing API status and available endpoints
app.get('/', (_req, res) => {
  res.status(200).json({
    message: 'PulseWorks AI Backend API is running.',
    endpoints: ['/api/health', '/api/users', '/api/tasks'],
  });
});

// Simple health check route
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Mount resource routes
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);

// Catch unknown routes and handle all errors cleanly
app.use(notFound);
app.use(errorHandler);

// Connect to MongoDB and start the Express server
async function startServer() {
  const port = process.env.PORT || 5000;
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.error('Missing MONGO_URI in .env file.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
