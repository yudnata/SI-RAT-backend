/**
 * Generic Joi validation middleware
 * Usage: validate(schema) or validate(schema, 'query')
 */
export const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const messages = error.details.map((d) => d.message).join(', ');
      return res.status(400).json({
        status: 'error',
        message: messages,
      });
    }

    req[source] = value;
    next();
  };
};
