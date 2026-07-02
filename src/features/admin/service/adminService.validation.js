import Joi from 'joi';

export const createServiceSchema = Joi.object({
  name: Joi.string().trim().min(3).max(100).required()
    .messages({ 'any.required': 'Nama layanan wajib diisi' }),
  slug: Joi.string().trim().min(3).max(50).pattern(/^[a-z0-9_]+$/).required()
    .messages({
      'any.required': 'Slug wajib diisi',
      'string.pattern.base': 'Slug hanya boleh berisi huruf kecil, angka, dan underscore',
    }),
  tags: Joi.array().items(Joi.string()).default([]),
  requirements: Joi.array().items(Joi.string()).min(1).required()
    .messages({ 'any.required': 'Persyaratan dokumen wajib diisi', 'array.min': 'Minimal 1 persyaratan dokumen' }),
  requirementKeys: Joi.array().items(Joi.string()).min(1).required()
    .messages({ 'any.required': 'Keys persyaratan wajib diisi', 'array.min': 'Minimal 1 key persyaratan' }),
  flow: Joi.string().required().messages({ 'any.required': 'Deskripsi alur wajib diisi' }),
  flowSteps: Joi.array().items(Joi.string()).default([]),
  needsKaling: Joi.boolean().required(),
  needsKelurahan: Joi.boolean().required(),
  specificFields: Joi.array().items(Joi.object({
    name: Joi.string().required(),
    label: Joi.string().required(),
    type: Joi.string().valid('text', 'textarea', 'date', 'select').required(),
    placeholder: Joi.string().allow('', null),
    options: Joi.array().items(Joi.string()).allow(null),
  })).default([]),
  templateType: Joi.string().allow('', null),
});

export const updateServiceSchema = Joi.object({
  name: Joi.string().trim().min(3).max(100),
  tags: Joi.array().items(Joi.string()),
  requirements: Joi.array().items(Joi.string()),
  requirementKeys: Joi.array().items(Joi.string()),
  flow: Joi.string(),
  flowSteps: Joi.array().items(Joi.string()),
  needsKaling: Joi.boolean(),
  needsKelurahan: Joi.boolean(),
  specificFields: Joi.array().items(Joi.object({
    name: Joi.string().required(),
    label: Joi.string().required(),
    type: Joi.string().valid('text', 'textarea', 'date', 'select').required(),
    placeholder: Joi.string().allow('', null),
    options: Joi.array().items(Joi.string()).allow(null),
  })),
  templateType: Joi.string().allow('', null),
  isActive: Joi.boolean(),
});
