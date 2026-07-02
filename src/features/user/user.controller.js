import * as userService from './user.service.js';
import { success } from '../../common/utils/response.js';

export const getProfile = async (req, res, next) => {
  try {
    const user = await userService.getProfile(req.user.id);
    return success(res, { user });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const user = await userService.updateProfile(req.user.id, req.body);
    return success(res, { user }, 'Profil berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

export const getUserDocuments = async (req, res, next) => {
  try {
    const documents = await userService.getUserDocuments(req.user.id);
    return success(res, { documents });
  } catch (error) {
    next(error);
  }
};

export const uploadDocument = async (req, res, next) => {
  try {
    const { documentKey, documentName } = req.body;
    const doc = await userService.uploadUserDocument(req.user.id, req.file, documentKey, documentName);
    return success(res, { document: doc }, 'Dokumen berhasil diunggah');
  } catch (error) {
    next(error);
  }
};

export const deleteDocument = async (req, res, next) => {
  try {
    await userService.deleteUserDocument(req.user.id, req.params.id);
    return success(res, null, 'Dokumen berhasil dihapus');
  } catch (error) {
    next(error);
  }
};
