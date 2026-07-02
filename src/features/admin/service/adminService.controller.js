import * as adminService from './adminService.service.js';
import { success, created } from '../../../common/utils/response.js';

export const getAll = async (req, res, next) => {
  try {
    const services = await adminService.getAllServicesAdmin();
    return success(res, { services });
  } catch (error) {
    next(error);
  }
};

export const create = async (req, res, next) => {
  try {
    const service = await adminService.createServiceAdmin(req.body);
    return created(res, { service }, 'Layanan berhasil dibuat');
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const service = await adminService.updateServiceAdmin(req.params.id, req.body);
    return success(res, { service }, 'Layanan berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

export const toggleStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const service = await adminService.toggleServiceStatusAdmin(req.params.id, isActive);
    const msg = isActive ? 'Layanan diaktifkan' : 'Layanan dinonaktifkan';
    return success(res, { service }, msg);
  } catch (error) {
    next(error);
  }
};
