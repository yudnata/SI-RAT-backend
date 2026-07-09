import Joi from 'joi';

export const registerSchema = Joi.object({
  namaLengkap: Joi.string().trim().min(3).max(100).required()
    .messages({ 'any.required': 'Nama lengkap wajib diisi' }),
  nik: Joi.string().trim().length(16).pattern(/^\d+$/).required()
    .messages({
      'string.length': 'NIK harus 16 digit',
      'string.pattern.base': 'NIK hanya boleh berisi angka',
      'any.required': 'NIK wajib diisi',
    }),
  email: Joi.string().trim().email().required()
    .messages({ 'any.required': 'Email wajib diisi', 'string.email': 'Format email tidak valid' }),
  noWhatsapp: Joi.string().trim().min(10).max(15).pattern(/^\d+$/).required()
    .messages({ 'any.required': 'Nomor WhatsApp wajib diisi' }),
  password: Joi.string().min(6).max(128).optional(),
  domisili: Joi.string().trim().required()
    .messages({ 'any.required': 'Domisili wajib diisi' }),
  kelurahan: Joi.string().trim().required()
    .messages({ 'any.required': 'Kelurahan wajib diisi' }),
  alamat: Joi.string().trim().required()
    .messages({ 'any.required': 'Alamat wajib diisi' }),
  tempatLahir: Joi.string().trim().required()
    .messages({ 'any.required': 'Tempat lahir wajib diisi' }),
  tanggalLahir: Joi.string().trim().required()
    .messages({ 'any.required': 'Tanggal lahir wajib diisi' }),
  jenisKelamin: Joi.string().trim().valid('Laki-laki', 'Perempuan').required()
    .messages({ 'any.required': 'Jenis kelamin wajib diisi', 'any.only': 'Jenis kelamin tidak valid' }),
  agama: Joi.string().trim().required()
    .messages({ 'any.required': 'Agama wajib diisi' }),
  pekerjaan: Joi.string().trim().required()
    .messages({ 'any.required': 'Pekerjaan wajib diisi' }),
});

export const loginSchema = Joi.object({
  identifier: Joi.string().trim().required()
    .messages({ 'any.required': 'NIK/Email/No. HP wajib diisi' }),
  password: Joi.string().required()
    .messages({ 'any.required': 'Password wajib diisi' }),
});

export const refreshSchema = Joi.object({
  refreshToken: Joi.string().required()
    .messages({ 'any.required': 'Refresh token wajib diisi' }),
});
