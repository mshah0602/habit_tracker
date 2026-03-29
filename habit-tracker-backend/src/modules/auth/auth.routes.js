const router     = require('express').Router();
const controller = require('./auth.controller');
const authenticate = require('../../middleware/auth');
const validate   = require('../../middleware/validate');
const { registerSchema, loginSchema, updateMeSchema, changePasswordSchema } = require('./auth.schemas');

// Public
router.post('/register', validate(registerSchema), controller.register);
router.post('/login',    validate(loginSchema),    controller.login);

// Protected
router.get('/me',       authenticate, controller.getMe);
router.put('/me',       authenticate, validate(updateMeSchema),      controller.updateMe);
router.put('/me/password', authenticate, validate(changePasswordSchema), controller.changePassword);
router.post('/logout',  authenticate, controller.logout);

module.exports = router;
