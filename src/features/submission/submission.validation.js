import Joi from 'joi';

export const createSubmissionSchema = Joi.object({
  serviceId: Joi.string().uuid().required()
    .messages({ 'any.required': 'Service ID wajib diisi' }),
  formData: Joi.object().required()
    .messages({ 'any.required': 'Data form wajib diisi' }),
});

export const kalingApproveSchema = Joi.object({
  note: Joi.string().allow('', null),
});

export const kalingRejectSchema = Joi.object({
  reason: Joi.string().min(5).required()
    .messages({ 'any.required': 'Alasan penolakan wajib diisi', 'string.min': 'Alasan minimal 5 karakter' }),
});

export const kelurahanValidateSchema = Joi.object({
  method: Joi.string().valid('tte', 'upload_fisik').required()
    .messages({ 'any.required': 'Metode tanda tangan wajib dipilih' }),
  passphrase: Joi.string().when('method', {
    is: 'tte',
    then: Joi.string().required().messages({ 'any.required': 'Passphrase TTE wajib diisi' }),
    otherwise: Joi.string().allow('', null),
  }),
  note: Joi.string().allow('', null),
});

export const kelurahanRejectSchema = Joi.object({
  reason: Joi.string().min(5).required()
    .messages({ 'any.required': 'Alasan penolakan wajib diisi', 'string.min': 'Alasan minimal 5 karakter' }),
});
