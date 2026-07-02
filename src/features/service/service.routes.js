import express from 'express';
import * as serviceController from './service.controller.js';

const router = express.Router();

router.get('/', serviceController.getAll);
router.get('/:slug', serviceController.getBySlug);

export default router;
