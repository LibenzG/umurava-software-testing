import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure directories exist
const portfolioDir = path.join(__dirname, '../../uploads/portfolios');
const certificateDir = path.join(__dirname, '../../uploads/certificates');
const avatarDir = path.join(__dirname, '../../uploads/avatars');

[portfolioDir, certificateDir, avatarDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure storage generator
const createDiskStorage = (destinationDir, prefix) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, destinationDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueName = `${prefix}_${Date.now()}_${crypto.randomBytes(8).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  });

// Portfolio Upload Config: jpg, jpeg, png, webp (max 5MB)
export const portfolioUpload = multer({
  storage: createDiskStorage(portfolioDir, 'port'),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      const err = new Error('Invalid file type. Only JPG, PNG, and WEBP images are allowed for portfolios.');
      err.statusCode = 400;
      cb(err, false);
    }
  },
});

// Certificate Upload Config: pdf, jpg, jpeg, png (max 5MB)
export const certificateUpload = multer({
  storage: createDiskStorage(certificateDir, 'cert'),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['application/pdf', 'image/jpeg', 'image/png'];
    const allowedExts = ['.pdf', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      const err = new Error('Invalid file type. Only PDF, JPG, and PNG documents are allowed for certificates.');
      err.statusCode = 400;
      cb(err, false);
    }
  },
});

// Error handling wrapper middleware for Multer
export const handleUploadError = (uploadMiddleware) => {
  return (req, res, next) => {
    uploadMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'File size exceeds 5MB limit.',
          });
        }
        return res.status(400).json({
          success: false,
          message: `Upload error: ${err.message}`,
        });
      } else if (err) {
        return res.status(err.statusCode || 400).json({
          success: false,
          message: err.message,
        });
      }
      next();
    });
  };
};
