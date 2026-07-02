import app from './app.js';
import dotenv from 'dotenv';
import prisma from './src/common/database.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

// Connect database and start server
async function startServer() {
  try {
    // Verify DB Connection
    await prisma.$connect();
    console.log('Successfully connected to database.');

    app.listen(PORT, () => {
      console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle termination signals
const shutdown = async () => {
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

startServer();
