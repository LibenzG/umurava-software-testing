import prisma from '../config/prisma.js';

/**
 * Generate URL slug from category name
 * @param {string} name
 * @returns {string}
 */
const slugify = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

/**
 * List all active categories with approved artisan counts
 * GET /api/categories
 */
export const getCategories = async (req, res, next) => {
  try {
    const { includeInactive } = req.query;

    const where = includeInactive === 'true' && req.user?.role === 'ADMIN' ? {} : { isActive: true };

    const categories = await prisma.category.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            artisanProfiles: {
              where: {
                verificationStatus: 'APPROVED',
                user: { isActive: true, deletedAt: null },
              },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Categories retrieved successfully.',
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new category
 * POST /api/categories (Admin only)
 */
export const createCategory = async (req, res, next) => {
  try {
    const { name, slug, description, icon } = req.body;
    const finalSlug = slug || slugify(name);

    // Check slug uniqueness
    const existing = await prisma.category.findUnique({
      where: { slug: finalSlug },
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name or slug already exists.',
      });
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug: finalSlug,
        description: description || null,
        icon: icon || 'Briefcase',
        isActive: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing category
 * PATCH /api/categories/:id (Admin only)
 */
export const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, slug, description, icon, isActive } = req.body;

    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (slug !== undefined) updateData.slug = slug;
    if (description !== undefined) updateData.description = description;
    if (icon !== undefined) updateData.icon = icon;
    if (isActive !== undefined) updateData.isActive = isActive;

    const updated = await prisma.category.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete or Deactivate a category
 * DELETE /api/categories/:id (Admin only)
 * Rule: Block hard delete if artisans use it; deactivate instead.
 */
export const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { artisanProfiles: true },
        },
      },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    // Check if artisans are assigned to this category
    if (category._count.artisanProfiles > 0) {
      // Deactivate instead of hard delete
      const deactivated = await prisma.category.update({
        where: { id },
        data: { isActive: false },
      });

      return res.status(200).json({
        success: true,
        message: `Category is currently linked to ${category._count.artisanProfiles} artisan(s). It has been deactivated instead of permanently deleted to preserve profile integrity.`,
        data: deactivated,
      });
    }

    // If unused by artisans, safe to delete permanently
    await prisma.category.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
