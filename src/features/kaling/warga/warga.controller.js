import * as wargaService from './warga.service.js';
import { success } from '../../../common/utils/response.js';

export const getList = async (req, res, next) => {
  try {
    const list = await wargaService.getWargaListByKalingArea(req.user.id);
    return success(res, { warga: list, citizens: list });
  } catch (error) {
    next(error);
  }
};
