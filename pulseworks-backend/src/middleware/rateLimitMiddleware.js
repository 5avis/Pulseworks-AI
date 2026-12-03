import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

// Global IP-based fallback limiter protecting all /api routes (including unauthenticated hits)
export const globalIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many requests from this IP. Please try again later.',
  },
});

// Dedicated per-user limiter for /api/ai routes (must run after protect middleware)
export const aiUserLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: () => Number(process.env.AI_RATE_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip || 'unknown'),
  message: {
    message: 'Too many AI requests. Please try again later.',
  },
});
