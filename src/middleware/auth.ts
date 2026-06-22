import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import {
  JWT_SECRET,
  REFRESH_TOKEN_SECRET,
  REFRESH_TOKEN_EXPIRES_IN,
  JWT_EXPIRES_IN,
} from '../config/env';
import logger from '../config/logger';

const prisma = new PrismaClient();

// ── Augment Express Request ───────────────────────────────────────────────────
export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: string;
  emailVerified: boolean;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
  emailVerified: boolean;
  sessionId: string;
  iat?: number;
  exp?: number;
}

// ── Token extraction helper ───────────────────────────────────────────────────
const extractToken = (req: Request): string | null => {
  // 1. Authorization: Bearer <token>
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }

  // 2. Cookie: access_token=<token>
  if (req.cookies && req.cookies.access_token) {
    return req.cookies.access_token as string;
  }

  return null;
};

// ── authenticate ─────────────────────────────────────────────────────────────
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractToken(req);

    if (!token) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication token required' },
      });
      return;
    }

    let payload: JwtPayload;
    try {
      payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    } catch (jwtErr) {
      if (jwtErr instanceof jwt.TokenExpiredError) {
        res.status(401).json({
          success: false,
          error: { code: 'TOKEN_EXPIRED', message: 'Access token has expired' },
        });
        return;
      }
      res.status(401).json({
        success: false,
        error: { code: 'INVALID_TOKEN', message: 'Invalid access token' },
      });
      return;
    }

    // Verify session still exists
    const session = await prisma.session.findUnique({
      where: { id: payload.sessionId },
    });

    if (!session) {
      res.status(401).json({
        success: false,
        error: { code: 'SESSION_EXPIRED', message: 'Session no longer valid' },
      });
      return;
    }

    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, emailVerified: true },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User account not found' },
      });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      emailVerified: user.emailVerified,
      sessionId: payload.sessionId,
    };

    next();
  } catch (err) {
    logger.error('authenticate middleware error', err);
    next(err);
  }
};

// ── optionalAuth ──────────────────────────────────────────────────────────────
export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractToken(req);
    if (!token) {
      next();
      return;
    }

    let payload: JwtPayload;
    try {
      payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    } catch {
      next();
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, emailVerified: true },
    });

    if (user) {
      req.user = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        emailVerified: user.emailVerified,
        sessionId: payload.sessionId,
      };
    }

    next();
  } catch (err) {
    logger.error('optionalAuth middleware error', err);
    next();
  }
};

// ── requireAdmin ──────────────────────────────────────────────────────────────
export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
    return;
  }

  if (req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
    res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Admin privileges required' },
    });
    return;
  }

  next();
};

// ── requireSuperAdmin ─────────────────────────────────────────────────────────
export const requireSuperAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
    return;
  }

  if (req.user.role !== 'SUPER_ADMIN') {
    res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Super-admin privileges required' },
    });
    return;
  }

  next();
};
