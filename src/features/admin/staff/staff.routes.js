import express from 'express';
import * as staffController from './staff.controller.js';
import { validate } from '../../../common/middleware/validate.middleware.js';
import { createStaffSchema, updateStaffSchema } from './staff.validation.js';

const router = express.Router();

router.get('/', staffController.getAll);
router.post('/', validate(createStaffSchema), staffController.create);
router.put('/:id', validate(updateStaffSchema), staffController.update);
router.patch('/:id/status', staffController.toggleStatus);
router.delete('/:id', staffController.remove);

export default router;
