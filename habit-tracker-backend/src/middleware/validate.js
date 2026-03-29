/**
 * Joi validation middleware factory.
 * Returns an Express middleware that validates req.body against a Joi schema.
 *
 * @param {import('joi').Schema} schema - Joi schema to validate against
 * @returns {import('express').RequestHandler}
 */
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,      // collect all errors before returning
    stripUnknown: true,     // remove undeclared keys from the body
  });

  if (error) {
    const details = error.details.map((d) => ({
      field:   d.path.join('.'),
      message: d.message,
    }));

    return res.status(400).json({
      success: false,
      error: {
        code:    'VALIDATION_ERROR',
        message: 'Request body validation failed',
        details,
      },
    });
  }

  // Replace req.body with the stripped/coerced value from Joi
  req.body = value;
  next();
};

module.exports = validate;
