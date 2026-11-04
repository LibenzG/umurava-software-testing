import prisma from '../config/prisma.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sanitizePublicArtisan, maskNationalId } from '../utils/masking.js';
import { VERIFICATION_STATUSES } from '../constants/enums.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Public Search & Filter for Approved Artisans
 * GET /api/artisans
 */
export const getArtisans = async (req, res, next) => {
  try {
    const {
      category,
      district,
      minPrice,
      maxPrice,
      minRating,
      search,
      availableDate,
      sortBy = 'rating',
      page = 1,
      limit = 10,
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNumber - 1) * take;

    // Base query conditions: ONLY approved, active, non-deleted artisans
    const where = {
      verificationStatus: VERIFICATION_STATUSES.APPROVED,
      user: {
        isActive: true,
        deletedAt: null,
      },
    };

    // Category filter (match slug or id)
    if (category) {
      where.category = {
        OR: [{ slug: category }, { id: category }],
        isActive: true,
      };
    }

    // District filter (case-insensitive check)
    if (district) {
      where.district = {
        equals: district,
      };
    }

    // Price range filters in RWF
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.startingPrice = {};
      if (minPrice !== undefined) where.startingPrice.gte = parseInt(minPrice, 10);
      if (maxPrice !== undefined) where.startingPrice.lte = parseInt(maxPrice, 10);
    }

    // Rating filter
    if (minRating !== undefined) {
      where.averageRating = {
        gte: parseFloat(minRating),
      };
    }

    // Keyword search on artisan bio or user full name
    if (search) {
      where.OR = [
        { bio: { contains: search } },
        { user: { fullName: { contains: search } } },
        { category: { name: { contains: search } } },
      ];
    }

    // Availability date filter (0=Sun, 1=Mon, ..., 6=Sat)
    if (availableDate) {
      const parsedDate = new Date(availableDate);
      if (!isNaN(parsedDate.getTime())) {
        const dayOfWeek = parsedDate.getUTCDay();
        where.availabilitySlots = {
          some: {
            dayOfWeek,
            isAvailable: true,
          },
        };
      }
    }

    // Sorting order
    let orderBy = [{ averageRating: 'desc' }, { totalReviews: 'desc' }];
    if (sortBy === 'price_asc') orderBy = [{ startingPrice: 'asc' }];
    if (sortBy === 'price_desc') orderBy = [{ startingPrice: 'desc' }];
    if (sortBy === 'experience') orderBy = [{ yearsOfExperience: 'desc' }];
    if (sortBy === 'newest') orderBy = [{ createdAt: 'desc' }];

    // Execute query and total count in parallel
    const [rawArtisans, total] = await Promise.all([
      prisma.artisanProfile.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
              createdAt: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
              icon: true,
            },
          },
          portfolioImages: {
            select: {
              id: true,
              imageUrl: true,
              title: true,
            },
            take: 3,
          },
        },
        orderBy,
        skip,
        take,
      }),
      prisma.artisanProfile.count({ where }),
    ]);

    // Sanitize records to ensure NO National ID or private phone numbers leak
    const artisans = rawArtisans.map((artisan) => sanitizePublicArtisan(artisan));

    return res.status(200).json({
      success: true,
      message: 'Artisans retrieved successfully.',
      data: {
        artisans,
        pagination: {
          total,
          page: pageNumber,
          limit: take,
          totalPages: Math.ceil(total / take) || 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Public Full Artisan Profile Detail
 * GET /api/artisans/:id
 */
export const getArtisanById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const rawArtisan = await prisma.artisanProfile.findFirst({
      where: {
        OR: [{ id }, { userId: id }],
        verificationStatus: VERIFICATION_STATUSES.APPROVED,
        user: {
          isActive: true,
          deletedAt: null,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            createdAt: true,
          },
        },
        category: true,
        portfolioImages: {
          orderBy: { createdAt: 'desc' },
        },
        availabilitySlots: {
          where: { isAvailable: true },
          orderBy: { dayOfWeek: 'asc' },
        },
        reviews: {
          where: { isHidden: false },
          include: {
            client: {
              select: {
                id: true,
                fullName: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: {
          select: {
            bookings: true,
            reviews: true,
          },
        },
      },
    });

    if (!rawArtisan) {
      return res.status(404).json({
        success: false,
        message: 'Artisan not found or account is pending administrative verification.',
      });
    }

    const sanitized = sanitizePublicArtisan(rawArtisan);

    return res.status(200).json({
      success: true,
      message: 'Artisan profile retrieved successfully.',
      data: sanitized,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Own Artisan Profile (Authenticated Artisan Only)
 * GET /api/artisans/me
 */
export const getMyArtisanProfile = async (req, res, next) => {
  try {
    const profile = await prisma.artisanProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        category: true,
        portfolioImages: { orderBy: { createdAt: 'desc' } },
        certificates: { orderBy: { createdAt: 'desc' } },
        availabilitySlots: { orderBy: { dayOfWeek: 'asc' } },
      },
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Artisan profile not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile retrieved successfully.',
      data: {
        ...profile,
        maskedNationalId: maskNationalId(profile.nationalIdNumber),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update Own Artisan Profile
 * PATCH /api/artisans/me
 */
export const updateMyArtisanProfile = async (req, res, next) => {
  try {
    const profile = await prisma.artisanProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Artisan profile not found.',
      });
    }

    const {
      bio,
      yearsOfExperience,
      district,
      sector,
      address,
      priceType,
      startingPrice,
      categoryId,
      nationalIdNumber,
    } = req.body;

    // If changing category, verify category exists
    if (categoryId) {
      const categoryExists = await prisma.category.findUnique({ where: { id: categoryId } });
      if (!categoryExists) {
        return res.status(404).json({
          success: false,
          message: 'Selected category does not exist.',
        });
      }
    }

    const updateData = {};
    if (bio !== undefined) updateData.bio = bio;
    if (yearsOfExperience !== undefined) updateData.yearsOfExperience = yearsOfExperience;
    if (district !== undefined) updateData.district = district;
    if (sector !== undefined) updateData.sector = sector;
    if (address !== undefined) updateData.address = address;
    if (priceType !== undefined) updateData.priceType = priceType;
    if (startingPrice !== undefined) updateData.startingPrice = startingPrice;
    if (categoryId !== undefined) updateData.categoryId = categoryId;
    if (nationalIdNumber !== undefined) updateData.nationalIdNumber = nationalIdNumber;

    const updated = await prisma.artisanProfile.update({
      where: { id: profile.id },
      data: updateData,
      include: { category: true },
    });

    return res.status(200).json({
      success: true,
      message: 'Artisan profile updated successfully.',
      data: {
        ...updated,
        maskedNationalId: maskNationalId(updated.nationalIdNumber),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Upload a Portfolio Image (Max 10 Images per artisan)
 * POST /api/artisans/me/portfolio
 */
export const uploadPortfolioImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file uploaded. Supported formats: JPG, PNG, WEBP.',
      });
    }

    const profile = await prisma.artisanProfile.findUnique({
      where: { userId: req.user.id },
      include: { portfolioImages: true },
    });

    if (!profile) {
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Artisan profile not found.',
      });
    }

    // Limit check: Maximum 10 portfolio images
    if (profile.portfolioImages.length >= 10) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'Maximum 10 portfolio images allowed per artisan.',
      });
    }

    const imageUrl = `/uploads/portfolios/${req.file.filename}`;
    const newImage = await prisma.portfolioImage.create({
      data: {
        artisanProfileId: profile.id,
        imageUrl,
        title: req.body.title || null,
        caption: req.body.caption || null,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Portfolio image uploaded successfully.',
      data: newImage,
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

/**
 * Delete a Portfolio Image (Ownership Enforced)
 * DELETE /api/artisans/me/portfolio/:id
 */
export const deletePortfolioImage = async (req, res, next) => {
  try {
    const { id } = req.params;

    const image = await prisma.portfolioImage.findUnique({
      where: { id },
      include: { artisanProfile: true },
    });

    if (!image) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio image not found.',
      });
    }

    // Strict ownership verification: artisan can only delete their own image
    if (image.artisanProfile.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to delete this portfolio image.',
      });
    }

    // Delete database record
    await prisma.portfolioImage.delete({ where: { id } });

    // Clean up file on disk
    const diskPath = path.join(__dirname, '../../', image.imageUrl);
    if (fs.existsSync(diskPath)) {
      fs.unlinkSync(diskPath);
    }

    return res.status(200).json({
      success: true,
      message: 'Portfolio image deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Upload a Certificate for Admin Verification
 * POST /api/artisans/me/certificates
 */
export const uploadCertificate = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No certificate document uploaded. Supported formats: PDF, JPG, PNG.',
      });
    }

    const profile = await prisma.artisanProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!profile) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Artisan profile not found.',
      });
    }

    const { title, issuingOrg, issueYear } = req.body;
    const fileUrl = `/uploads/certificates/${req.file.filename}`;

    const certificate = await prisma.certificate.create({
      data: {
        artisanProfileId: profile.id,
        title: title || 'Professional Vocational Certificate',
        fileUrl,
        issuingOrg: issuingOrg || null,
        issueYear: issueYear ? parseInt(issueYear, 10) : null,
        verificationStatus: VERIFICATION_STATUSES.PENDING,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Certificate uploaded successfully and queued for administrator verification.',
      data: certificate,
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};
