import express from 'express';
import * as wargaController from './warga.controller.js';

const router = express.Router();

router.get('/', wargaController.getQueue);
router.patch('/:id/verify', wargaController.verify);

export default router;
