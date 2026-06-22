import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import redisClient from '../config/redis';
import logger from '../config/logger';

// ── Helper: build a rate limiter with Redis backing ───────────────────────────
const buildLimiter = (options: {
  windowMs: number;
  max: number;
  keyPrefix: string;
  message: string;
}) => {
  return rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    standardHeaders: true,   // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false,     // Disable the `X-RateLimit-*` headers
    message: {
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: options.message,
      },
    },
    store: new RedisStore({
      // @ts-ignore — sendCommand signature varies across ioredis versions
      sendCommand: (...args: string[]) => (redisClient as any).call(...args),
      prefix: `rl:${options.keyPrefix}:`,
    }),
    skip: (req) => {
      // Never rate-limit health-check endpoint
      return req.path === '/health';
    },
    handler: (req, res, _next, optionsLocal) => {
      logger.warn(`Rate limit exceeded: ${options.keyPrefix} – IP ${req.ip}`);
      res.status(429).json(optionsLocal.message);
    },
  });
};

// ── Exported limiters ─────────────────────────────────────────────────────────

/**
 * General API limiter: 100 requests per 15 minutes per IP.
 */
export const generalLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  keyPrefix: 'general',
  message: 'Too many requests. Please try again in 15 minutes.',
});

/**
 * Auth endpoints limiter: 10 requests per 15 minutes per IP.
 * Applies to login, register, forgot-password, reset-password.
 */
export const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'auth',
  message:
    'Too many authentication attempts. Please wait 15 minutes before trying again.',
});

/**
 * Upload limiter: 20 requests per hour per IP.
 */
export const uploadLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  max: 20,
  keyPrefix: 'upload',
  message: 'Upload limit reached. You may upload up to 20 files per hour.',
});
