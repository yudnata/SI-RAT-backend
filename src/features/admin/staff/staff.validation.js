import Joi from 'joi';

export const createStaffSchema = Joi.object({
  namaLengkap: Joi.string().trim().min(3).max(100).required()
    .messages({ 'any.required': 'Nama lengkap wajib diisi' }),
  email: Joi.string().trim().email().required()
    .messages({ 'any.required': 'Email wajib diisi', 'string.email': 'Format email tidak valid' }),
  role: Joi.string().valid('KALING', 'KELURAHAN').required()
    .messages({ 'any.required': 'Role wajib diisi', 'any.only': 'Role harus KALING atau KELURAHAN' }),
  area: Joi.string().trim().required()
    .messages({ 'any.required': 'Wilayah/Lingkungan wajib diisi' }),
  password: Joi.string().min(6).max(128).required()
    .messages({ 'any.required': 'Password wajib diisi', 'string.min': 'Password minimal 6 karakter' }),
});

export const updateStaffSchema = Joi.object({
  namaLengkap: Joi.string().trim().min(3).max(100),
  email: Joi.string().trim().email(),
  role: Joi.string().valid('KALING', 'KELURAHAN'),
  area: Joi.string().trim(),
  password: Joi.string().min(6).max(128),
  isActive: Joi.boolean(),
});
