import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { error } from 'node:console';
import { prisma } from '../src/lib/prisma.js'

type AuthTokenPayload = jwt.JwtPayload & {
  userId: number;
};

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'No token provided',
    });
  }

  const token = authHeader.slice('Bearer '.length).trim();

  if (!token) {
    return res.status(401).json({
      error: 'Invalid token format',
    });
  }

  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    console.error('JWT_SECRET is not configured');
    return res.status(500).json({
      error: 'Server configuration error',
    });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret, {
      algorithms: ['HS256'] 
    }) as AuthTokenPayload;

    if (!Number.isInteger(decoded.userId) || decoded.userId <= 0) {
      return res.status(401).json({
        error: 'Unauthorized',
      });
    }

    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({
      error: 'Invalid token',
    });
  }
};

export const adminMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.userId) {
    return res.status(401).json({
      error: 'Unauthorized',
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.userId,
      },
      select: {
        role: true,
      },
    });

    if (user === null) {
      return res.status(401).json({
        error: 'User does not exist',
      });
    }

    if (user.role !== 'ADMIN') {
      return res.status(403).json({
        error: 'Forbidden',
      });
    }

    next();
  } catch (error) {
    console.error('Admin authorization error:', error);

    return res.status(500).json({
      error: 'Internal server error',
    });
  }
};

