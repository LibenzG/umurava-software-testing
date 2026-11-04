import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import { ROLES, VERIFICATION_STATUSES } from '../constants/enums.js';
import { normalizeRwandaPhone } from '../utils/phone.js';

/**
 * Generate standard JWT Token
 * @param {object} user
 * @returns {string}
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET || 'umurava_super_secret_jwt_key_2026_auca_software_modeling',
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

/**
 * Strip sensitive fields (e.g. passwordHash) from user object
 * @param {object} user
 * @returns {object}
 */
const sanitizeUser = (user) => {
  const { passwordHash, deletedAt, ...safeUser } = user;
  return safeUser;
};

/**
 * Register a new User (CLIENT or ARTISAN)
 * POST /api/auth/register
 */
export const register = async (req, res, next) => {
  try {
    const {
      email,
      password,
      fullName,
      phone,
      role,
      avatarUrl,
      // Artisan-specific inputs
      categoryId,
      district,
      sector,
      address,
      bio,
      yearsOfExperience,
      priceType,
      startingPrice,
      nationalIdNumber,
    } = req.body;

    // Security check: ADMIN role can never be self-registered
    if (role === ROLES.ADMIN) {
      return res.status(400).json({
        success: false,
        message: 'Administrator accounts cannot be created via public registration.',
      });
    }

    // Check email uniqueness
    const existingEmail = await prisma.user.findUnique({
      where: { email },
    });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    // Check phone uniqueness
    const existingPhone = await prisma.user.findUnique({
      where: { phone },
    });
    if (existingPhone) {
      return res.status(409).json({
        success: false,
        message: 'An account with this phone number already exists.',
      });
    }

    // If registering as ARTISAN, verify category exists
    if (role === ROLES.ARTISAN) {
      const categoryExists = await prisma.category.findUnique({
        where: { id: categoryId },
      });
      if (!categoryExists) {
        return res.status(404).json({
          success: false,
          message: 'Selected trade category does not exist.',
        });
      }
    }

    // Hash password (10 salt rounds)
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user and profile in atomic transaction
    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          fullName,
          phone,
          role,
          avatarUrl: avatarUrl || null,
        },
      });

      if (role === ROLES.ARTISAN) {
        await tx.artisanProfile.create({
          data: {
            userId: user.id,
            categoryId,
            district,
            sector,
            address: address || null,
            bio: bio || null,
            yearsOfExperience: yearsOfExperience || 0,
            priceType: priceType || 'HOURLY',
            startingPrice: startingPrice || 0,
            nationalIdNumber: nationalIdNumber || null,
            verificationStatus: VERIFICATION_STATUSES.PENDING,
            averageRating: 0.0,
            totalReviews: 0,
          },
        });
      }

      return tx.user.findUnique({
        where: { id: user.id },
        include: {
          artisanProfile: {
            include: { category: true },
          },
        },
      });
    });

    const token = generateToken(newUser);

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      data: {
        token,
        user: sanitizeUser(newUser),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Authenticate User & Issue JWT
 * POST /api/auth/login
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Allow login via email or Rwandan phone
    const normalizedPhone = normalizeRwandaPhone(email);
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email.toLowerCase() },
          ...(normalizedPhone ? [{ phone: normalizedPhone }] : [{ phone: email }]),
        ],
      },
      include: {
        artisanProfile: {
          include: { category: true },
        },
      },
    });

    // Generic error message: never reveal whether email or password was wrong
    const INVALID_CREDENTIALS_MSG = 'Invalid email or password.';

    if (!user) {
      return res.status(401).json({
        success: false,
        message: INVALID_CREDENTIALS_MSG,
      });
    }

    // Check account status: blocked if inactive or soft-deleted
    if (user.deletedAt !== null || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive or has been deactivated. Please contact support.',
      });
    }

    // Compare bcrypt hash
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: INVALID_CREDENTIALS_MSG,
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Current Authenticated User Profile
 * GET /api/auth/me
 */
export const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        artisanProfile: {
          include: {
            category: true,
            portfolioImages: true,
            certificates: true,
            availabilitySlots: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile retrieved successfully.',
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update Current Authenticated User Profile
 * PATCH /api/auth/me
 */
export const updateMe = async (req, res, next) => {
  try {
    const {
      fullName,
      phone,
      avatarUrl,
      // Artisan-specific updates
      bio,
      yearsOfExperience,
      district,
      sector,
      address,
      priceType,
      startingPrice,
      nationalIdNumber,
    } = req.body;

    // If phone is changing, ensure new phone is not taken by another user
    if (phone && phone !== req.user.phone) {
      const phoneTaken = await prisma.user.findUnique({
        where: { phone },
      });
      if (phoneTaken) {
        return res.status(409).json({
          success: false,
          message: 'This phone number is already registered to another account.',
        });
      }
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      // 1. Update basic user fields
      const userUpdateData = {};
      if (fullName !== undefined) userUpdateData.fullName = fullName;
      if (phone !== undefined) userUpdateData.phone = phone;
      if (avatarUrl !== undefined) userUpdateData.avatarUrl = avatarUrl || null;

      const user = await tx.user.update({
        where: { id: req.user.id },
        data: userUpdateData,
      });

      // 2. Update artisan profile if user is an artisan
      if (req.user.role === ROLES.ARTISAN) {
        const artisanUpdateData = {};
        if (bio !== undefined) artisanUpdateData.bio = bio;
        if (yearsOfExperience !== undefined) artisanUpdateData.yearsOfExperience = yearsOfExperience;
        if (district !== undefined) artisanUpdateData.district = district;
        if (sector !== undefined) artisanUpdateData.sector = sector;
        if (address !== undefined) artisanUpdateData.address = address;
        if (priceType !== undefined) artisanUpdateData.priceType = priceType;
        if (startingPrice !== undefined) artisanUpdateData.startingPrice = startingPrice;
        if (nationalIdNumber !== undefined) artisanUpdateData.nationalIdNumber = nationalIdNumber;

        if (Object.keys(artisanUpdateData).length > 0) {
          await tx.artisanProfile.update({
            where: { userId: req.user.id },
            data: artisanUpdateData,
          });
        }
      }

      return tx.user.findUnique({
        where: { id: req.user.id },
        include: {
          artisanProfile: {
            include: { category: true },
          },
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        user: sanitizeUser(updatedUser),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change Account Password
 * POST /api/auth/change-password
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    // Verify current password
    const isCurrentValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    // Hash and persist new password
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (error) {
    next(error);
  }
};
