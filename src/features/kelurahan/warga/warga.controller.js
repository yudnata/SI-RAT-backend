import * as wargaService from './warga.service.js';
import { success } from '../../../common/utils/response.js';

export const getQueue = async (req, res, next) => {
  try {
    const queue = await wargaService.getWargaQueue(req.user?.area);
    return success(res, { warga: queue, queue });
  } catch (error) {
    next(error);
  }
};

export const verify = async (req, res, next) => {
  try {
    const { isVerified, password } = req.body;
    const citizen = await wargaService.verifyWarga(req.params.id, isVerified, password);
    const msg = isVerified ? 'Warga berhasil diverifikasi' : 'Verifikasi warga dibatalkan/ditolak';
    return success(res, { citizen }, msg);
  } catch (error) {
    next(error);
  }
};
