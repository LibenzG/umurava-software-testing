import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import prisma from './config/prisma.js';
import { getJwtSecret } from './config/jwt.js';

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  try {
    // Fail fast if required security configuration is missing
    getJwtSecret();

    // Verify database connection
    await prisma.$connect();
    console.log(' Successfully connected to the SQLite database via Prisma ORM.');

    app.listen(PORT, () => {
      console.log(` Umurava Backend running on http://localhost:${PORT}`);
      console.log(` Health check available at http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error(' Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

startServer();
