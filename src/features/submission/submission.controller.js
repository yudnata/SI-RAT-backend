import * as submissionService from './submission.service.js';
import { success, created, paginate } from '../../common/utils/response.js';

// ─── MASYARAKAT ─────────────────────────────────────────────────────────────

export const create = async (req, res, next) => {
  try {
    const submission = await submissionService.createSubmission(req.user.id, req.body);
    return created(res, { submission }, 'Pengajuan berhasil dikirim');
  } catch (error) {
    next(error);
  }
};

export const getMySubmissions = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const result = await submissionService.getMySubmissions(req.user.id, {
      page: parseInt(page), limit: parseInt(limit), status,
    });
    return paginate(res, result);
  } catch (error) {
    next(error);
  }
};

export const getDetail = async (req, res, next) => {
  try {
    const submission = await submissionService.getSubmissionDetail(
      req.params.id, req.user.id, req.user.role,
    );
    return success(res, { submission });
  } catch (error) {
    next(error);
  }
};

export const uploadDocument = async (req, res, next) => {
  try {
    const { documentKey, documentLabel } = req.body;
    const doc = await submissionService.uploadSubmissionDocument(
      req.params.id, req.user.id, req.file, documentKey, documentLabel,
    );
    return created(res, { document: doc }, 'Dokumen berhasil diunggah');
  } catch (error) {
    next(error);
  }
};

export const downloadDocument = async (req, res, next) => {
  try {
    const result = await submissionService.getDownloadUrl(req.params.id, req.user.id, req.user.role);
    return success(res, result);
  } catch (error) {
    next(error);
  }
};

// ─── KALING ─────────────────────────────────────────────────────────────────

export const getKalingPending = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const result = await submissionService.getKalingPending(req.user.id, {
      page: parseInt(page), limit: parseInt(limit),
    });
    return paginate(res, result);
  } catch (error) {
    next(error);
  }
};

export const kalingApprove = async (req, res, next) => {
  try {
    const data = {
      note: req.body.note,
      signedFileBuffer: req.file?.buffer || null,
      signedFileName: req.file?.originalname || null,
      signedFileMimetype: req.file?.mimetype || null,
      signedFileSize: req.file?.size || null,
    };
    const result = await submissionService.kalingApprove(req.params.id, req.user.id, data);
    const msg = result.forwarded
      ? 'Permohonan disetujui dan diteruskan ke Kelurahan'
      : 'Surat pengantar berhasil diterbitkan';
    return success(res, result, msg);
  } catch (error) {
    next(error);
  }
};

export const kalingReject = async (req, res, next) => {
  try {
    const result = await submissionService.kalingReject(req.params.id, req.user.id, req.body.reason);
    return success(res, result, 'Permohonan berhasil ditolak');
  } catch (error) {
    next(error);
  }
};

export const getKalingHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const result = await submissionService.getKalingHistory(req.user.id, {
      page: parseInt(page), limit: parseInt(limit),
    });
    return paginate(res, result);
  } catch (error) {
    next(error);
  }
};

// ─── KELURAHAN ──────────────────────────────────────────────────────────────

export const getKelurahanPending = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const result = await submissionService.getKelurahanPending(req.user.id, {
      page: parseInt(page), limit: parseInt(limit),
    });
    return paginate(res, result);
  } catch (error) {
    next(error);
  }
};

export const kelurahanValidate = async (req, res, next) => {
  try {
    const data = {
      method: req.body.signatureMethod || req.body.method,
      passphrase: req.body.passphrase,
      note: req.body.note,
      nomorSurat: req.body.nomorSurat,
      signedFileBuffer: req.file?.buffer || null,
      signedFileName: req.file?.originalname || null,
      signedFileMimetype: req.file?.mimetype || null,
    };
    const result = await submissionService.kelurahanValidate(req.params.id, req.user.id, data);
    return success(res, result, 'Surat berhasil divalidasi dan diterbitkan');
  } catch (error) {
    next(error);
  }
};

export const kelurahanReject = async (req, res, next) => {
  try {
    const result = await submissionService.kelurahanReject(req.params.id, req.user.id, req.body.reason);
    return success(res, result, 'Permohonan berhasil ditolak');
  } catch (error) {
    next(error);
  }
};

export const getKelurahanHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const result = await submissionService.getKelurahanHistory(req.user.id, {
      page: parseInt(page), limit: parseInt(limit),
    });
    return paginate(res, result);
  } catch (error) {
    next(error);
  }
};
