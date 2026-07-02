import express from 'express';
import * as adminServiceController from './adminService.controller.js';
import { validate } from '../../../common/middleware/validate.middleware.js';
import { createServiceSchema, updateServiceSchema } from './adminService.validation.js';

const router = express.Router();

router.get('/', adminServiceController.getAll);
router.post('/', validate(createServiceSchema), adminServiceController.create);
router.put('/:id', validate(updateServiceSchema), adminServiceController.update);
router.patch('/:id/status', adminServiceController.toggleStatus);

export default router;
