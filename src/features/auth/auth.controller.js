import * as authService from './auth.service.js';
import { success, created } from '../../common/utils/response.js';

export const register = async (req, res, next) => {
  try {
    const result = await authService.registerUser(req.body);
    return created(res, result, 'Registrasi berhasil');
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
