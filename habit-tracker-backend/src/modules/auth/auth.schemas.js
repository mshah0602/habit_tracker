const Joi = require('joi');

const registerSchema = Joi.object({
  email:    Joi.string().email().required().messages({ 'string.email': 'Must be a valid email address' }),
  password: Joi.string().min(8).pattern(/[0-9]/).required().messages({
    'string.min':     'Password must be at least 8 characters',
    'string.pattern.base': 'Password must contain at least one number',
  }),
  name:     Joi.string().min(1).max(100).required(),
  timezone: Joi.string().max(50).default('UTC'),
});

const loginSchema = Joi.object({
  email:    Joi.string().email().required(),
  password: Joi.string().required(),
});

const updateMeSchema = Joi.object({
  name:     Joi.string().min(1).max(100),
  timezone: Joi.string().max(50),
}).min(1);

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword:     Joi.string().min(8).pattern(/[0-9]/).required().messages({
    'string.min':          'New password must be at least 8 characters',
    'string.pattern.base': 'New password must contain at least one number',
  }),
});

module.exports = { registerSchema, loginSchema, updateMeSchema, changePasswordSchema };
