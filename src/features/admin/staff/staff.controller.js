import * as staffService from './staff.service.js';
import { success, created } from '../../../common/utils/response.js';

export const getAll = async (req, res, next) => {
  try {
    const staff = await staffService.getAllStaff();
    return success(res, { staff });
  } catch (error) {
    next(error);
  }
};

export const create = async (req, res, next) => {
  try {
    const staff = await staffService.createStaff(req.body);
    return created(res, { staff }, 'Akun staf berhasil dibuat');
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const staff = await staffService.updateStaff(req.params.id, req.body);
    return success(res, { staff }, 'Data staf berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

export const toggleStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const staff = await staffService.toggleStaffStatus(req.params.id, isActive);
    const msg = isActive ? 'Akun staf berhasil diaktifkan' : 'Akun staf berhasil dinonaktifkan';
    return success(res, { staff }, msg);
  } catch (error) {
    next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    const result = await staffService.deleteStaff(req.params.id);
    return success(res, result.data || null, result.message);
  } catch (error) {
    next(error);
  }
};
