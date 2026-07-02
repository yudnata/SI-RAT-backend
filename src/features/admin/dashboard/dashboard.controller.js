import * as dashboardService from './dashboard.service.js';
import { success, paginate } from '../../../common/utils/response.js';

export const getStats = async (req, res, next) => {
  try {
    const stats = await dashboardService.getDashboardStats();
    return success(res, stats);
  } catch (error) {
    next(error);
  }
};

export const getLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await dashboardService.getSystemLogs({
      page: parseInt(page),
      limit: parseInt(limit),
    });
    return paginate(res, result);
  } catch (error) {
    next(error);
  }
};
