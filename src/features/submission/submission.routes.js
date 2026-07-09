import express from 'express';
import * as submissionController from './submission.controller.js';
import { validate } from '../../common/middleware/validate.middleware.js';
import { authorize } from '../../common/middleware/auth.middleware.js';
import { uploadSingle, handleUploadError } from '../../common/middleware/upload.middleware.js';
import {
  createSubmissionSchema,
  kalingRejectSchema,
  kelurahanRejectSchema,
} from './submission.validation.js';

const router = express.Router();

// ─── Masyarakat ─────────────────────────────────────────────────────────────
router.post('/', authorize('MASYARAKAT'), validate(createSubmissionSchema), submissionController.create);
router.get('/', authorize('MASYARAKAT'), submissionController.getMySubmissions);
router.get('/:id', submissionController.getDetail);
router.post('/:id/documents', authorize('MASYARAKAT'), uploadSingle('file'), handleUploadError, submissionController.uploadDocument);
router.get('/:id/download', authorize('MASYARAKAT', 'KALING', 'KELURAHAN'), submissionController.downloadDocument);

// ─── Kaling ─────────────────────────────────────────────────────────────────
router.get('/kaling/pending', authorize('KALING'), submissionController.getKalingPending);
router.post('/:id/kaling/approve', authorize('KALING'), uploadSingle('file'), handleUploadError, submissionController.kalingApprove);
router.post('/:id/kaling/reject', authorize('KALING'), validate(kalingRejectSchema), submissionController.kalingReject);
router.get('/kaling/history', authorize('KALING'), submissionController.getKalingHistory);

// ─── Kelurahan ──────────────────────────────────────────────────────────────
router.get('/kelurahan/pending', authorize('KELURAHAN'), submissionController.getKelurahanPending);
router.post('/:id/kelurahan/validate', authorize('KELURAHAN'), uploadSingle('file'), handleUploadError, submissionController.kelurahanValidate);
router.post('/:id/kelurahan/reject', authorize('KELURAHAN'), validate(kelurahanRejectSchema), submissionController.kelurahanReject);
router.get('/kelurahan/history', authorize('KELURAHAN'), submissionController.getKelurahanHistory);

export default router;
