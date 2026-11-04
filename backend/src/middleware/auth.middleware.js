import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';

/**
 * Authentication Middleware
 * Validates the JWT token in Authorization header, checks account status,
 * and attaches the authenticated user to req.user.
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required: No token provided',
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required: Invalid token format',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'umurava_super_secret_jwt_key_2026_auca_software_modeling'
      );
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Authentication token has expired. Please log in again.',
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token',
      });
    }

    // Lookup user in DB
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        avatarUrl: true,
        isActive: true,
        deletedAt: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found',
      });
    }

    // Reject soft-deleted or inactive users
    if (user.deletedAt !== null || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive or has been deactivated. Please contact support.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export default authenticate;
