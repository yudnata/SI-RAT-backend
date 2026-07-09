import './src/common/loadEnv.js';
import app from './app.js';
import prisma from './src/common/database.js';

const PORT = process.env.PORT || 5000;

// Connect database and start server
async function startServer() {
  try {
    // Verify DB Connection
    await prisma.$connect();
    console.log('Successfully connected to database.');
  } catch (error) {
    console.error('WARNING: Gagal terhubung ke database. Fitur terkait DB mungkin bermasalah, namun server tetap berjalan:', error.message);
  }

  app.listen(PORT, () => {
    console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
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
