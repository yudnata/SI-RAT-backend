import * as serviceService from './service.service.js';
import { success } from '../../common/utils/response.js';
import { NotFoundError } from '../../common/utils/errors.js';

export const getAll = async (req, res, next) => {
  try {
    const services = await serviceService.getAllServices(true);
    return success(res, { services });
  } catch (error) {
    next(error);
  }
};

export const getBySlug = async (req, res, next) => {
  try {
    const service = await serviceService.getServiceBySlug(req.params.slug);
    if (!service) throw new NotFoundError('Layanan tidak ditemukan');
    return success(res, { service });
  } catch (error) {
    next(error);
  }
};
