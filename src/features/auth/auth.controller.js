import * as authService from './auth.service.js';
import * as ocrService from './ocr.service.js';
import { success, created } from '../../common/utils/response.js';
import { ValidationError } from '../../common/utils/errors.js';

export const register = async (req, res, next) => {
  try {
    const result = await authService.registerUser(req.body, req.file || null);
    return created(res, result, 'Registrasi berhasil. Silakan menunggu verifikasi dari pihak kelurahan.');
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    const result = await authService.loginUser(identifier, password);
    return success(res, result, 'Login berhasil');
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const result = await authService.refreshToken(refreshToken);
    return success(res, result, 'Token refreshed');
  } catch (error) {
    next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await authService.getCurrentUser(req.user.id);
    return success(res, { user }, 'Profile retrieved');
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    // Client-side token invalidation (JWT is stateless)
    return success(res, null, 'Logout berhasil');
  } catch (error) {
    next(error);
  }
};

export const extractKtp = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ValidationError('File KTP tidak ditemukan. Harap unggah berkas KTP.');
    }

    // Perform OCR
    const rawText = await ocrService.performOcr(req.file.buffer);
    
    // Parse OCR raw text
    const extractedData = ocrService.parseKtpText(rawText);

    return success(res, extractedData, 'Data KTP berhasil diekstraksi');
  } catch (error) {
    next(error);
  }
};
