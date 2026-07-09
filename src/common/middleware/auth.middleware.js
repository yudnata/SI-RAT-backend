import jwt from 'jsonwebtoken';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.js';

import prisma from '../database.js';

/**
 * Verify JWT token middleware
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Access token required');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Verify user exists in database
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true, namaLengkap: true, area: true }
    });

    if (!user) {
      throw new UnauthorizedError('User no longer exists in database');
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      namaLengkap: user.namaLengkap,
      area: user.area,
    };

    next();
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return res.status(401).json({ status: 'error', message: err.message });
    }
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ status: 'error', message: 'Invalid or expired token' });
    }
    next(err);
  }
};

/**
 * Role-based authorization middleware
 * Usage: authorize('SUPER_ADMIN', 'KELURAHAN')
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Not authenticated' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: `Access denied. Required role: ${roles.join(' or ')}`,
      });
    }
    next();
  };
};
