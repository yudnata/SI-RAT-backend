import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

// Route Imports
import authRoutes from './src/features/auth/auth.routes.js';
import userRoutes from './src/features/user/user.routes.js';
import serviceRoutes from './src/features/service/service.routes.js';
import submissionRoutes from './src/features/submission/submission.routes.js';
import adminStaffRoutes from './src/features/admin/staff/staff.routes.js';
import adminServiceRoutes from './src/features/admin/service/adminService.routes.js';
import adminDashboardRoutes from './src/features/admin/dashboard/dashboard.routes.js';
import kelurahanWargaRoutes from './src/features/kelurahan/warga/warga.routes.js';
import kalingWargaRoutes from './src/features/kaling/warga/warga.routes.js';

// Middlewares
import { authenticate, authorize } from './src/common/middleware/auth.middleware.js';
import { AppError } from './src/common/utils/errors.js';

const app = express();

// Security HTTP headers
app.use(helmet());

// Development logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// CORS
app.use(cors());

// Limit requests from same API
const limiter = rateLimit({
  max: process.env.NODE_ENV === 'development' ? 10000 : 100, // Limit each IP to 10000 requests in dev
  windowMs: 15 * 60 * 1000, // 15 minutes
  message: 'Terlalu banyak permintaan dari IP ini, silakan coba lagi nanti.',
});
app.use('/api', limiter);

// Body parser
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running perfectly' });
});

// Mounted Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', authenticate, userRoutes);
app.use('/api/v1/services', serviceRoutes);
app.use('/api/v1/submissions', authenticate, submissionRoutes);

// Admin Routes
app.use('/api/v1/admin/staff', authenticate, authorize('SUPER_ADMIN'), adminStaffRoutes);
app.use('/api/v1/admin/services', authenticate, authorize('SUPER_ADMIN'), adminServiceRoutes);
app.use('/api/v1/admin/dashboard', authenticate, authorize('SUPER_ADMIN'), adminDashboardRoutes);

// Kelurahan Routes
app.use('/api/v1/kelurahan/warga', authenticate, authorize('KELURAHAN'), kelurahanWargaRoutes);

// Kaling Routes
app.use('/api/v1/kaling/warga', authenticate, authorize('KALING'), kalingWargaRoutes);

// 404 Route handler
app.all('*', (req, res, next) => {
  next(new AppError(`Tidak dapat menemukan ${req.originalUrl} di server ini!`, 404));
});

// Global Error Handler
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const status = err.status || 'error';

  console.error('ERROR:', err);

  res.status(statusCode).json({
    status,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

export default app;
