import express from 'express';
import * as authController from './auth.controller.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import { authenticate } from '../../common/middleware/auth.middleware.js';
import { registerSchema, loginSchema, refreshSchema } from './auth.validation.js';
import { uploadSingle, handleUploadError } from '../../common/middleware/upload.middleware.js';

const router = express.Router();

router.post('/register',
  uploadSingle('ktpFile'),
  handleUploadError,
  validate(registerSchema),
  authController.register
);
router.post('/ocr',
  uploadSingle('ktpFile'),
  handleUploadError,
  authController.extractKtp
);
router.post('/login', validate(loginSchema), authController.login);
router.post('/refresh', validate(refreshSchema), authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);

export default router;

