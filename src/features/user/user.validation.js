import Joi from 'joi';

export const updateProfileSchema = Joi.object({
  noWhatsapp: Joi.string().trim().min(10).max(15).pattern(/^\d+$/),
  alamat: Joi.string().trim().max(500),
  tempatLahir: Joi.string().trim().max(100),
  tanggalLahir: Joi.string().trim(),
  jenisKelamin: Joi.string().valid('Laki-laki', 'Perempuan'),
  agama: Joi.string().valid('Islam', 'Kristen', 'Kristen Protestan', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'),
  pekerjaan: Joi.string().trim().max(100),
  domisili: Joi.string().trim().max(200),
}).min(1);
