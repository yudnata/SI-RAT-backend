import express from 'express';
import * as userController from './user.controller.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import { uploadSingle, handleUploadError } from '../../common/middleware/upload.middleware.js';
import { updateProfileSchema } from './user.validation.js';

const router = express.Router();

router.get('/profile', userController.getProfile);
router.put('/profile', validate(updateProfileSchema), userController.updateProfile);
router.get('/documents', userController.getUserDocuments);
router.post('/documents', uploadSingle('file'), handleUploadError, userController.uploadDocument);
router.delete('/documents/:id', userController.deleteDocument);

export default router;
