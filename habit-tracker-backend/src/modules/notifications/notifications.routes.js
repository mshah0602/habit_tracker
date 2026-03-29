const router     = require('express').Router();
const controller = require('./notifications.controller');
const authenticate = require('../../middleware/auth');
const validate   = require('../../middleware/validate');
const Joi        = require('joi');

const prefsSchema = Joi.object({
  reminder_enabled: Joi.boolean(),
  streak_emails:    Joi.boolean(),
  weekly_summary:   Joi.boolean(),
  reminder_time:    Joi.string().pattern(/^\d{2}:\d{2}$/).messages({
    'string.pattern.base': 'reminder_time must be in HH:MM format',
  }),
}).min(1);

router.use(authenticate);

router.get('/preferences', controller.getPreferences);
router.put('/preferences', validate(prefsSchema), controller.updatePreferences);
router.get('/log',         controller.getLog);

module.exports = router;
