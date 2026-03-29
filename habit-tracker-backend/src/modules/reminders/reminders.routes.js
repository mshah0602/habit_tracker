const router     = require('express').Router();
const controller = require('./reminders.controller');
const authenticate = require('../../middleware/auth');
const validate   = require('../../middleware/validate');
const Joi        = require('joi');

const createSchema = Joi.object({
  habit_id:     Joi.string().uuid().required(),
  remind_time:  Joi.string().pattern(/^\d{2}:\d{2}$/).required().messages({
    'string.pattern.base': 'remind_time must be in HH:MM format',
  }),
  days_of_week: Joi.array().items(Joi.number().integer().min(0).max(6)).default([0,1,2,3,4,5,6]),
  message:      Joi.string().max(255).allow('', null),
});

const updateSchema = Joi.object({
  remind_time:  Joi.string().pattern(/^\d{2}:\d{2}$/).messages({
    'string.pattern.base': 'remind_time must be in HH:MM format',
  }),
  days_of_week: Joi.array().items(Joi.number().integer().min(0).max(6)),
  message:      Joi.string().max(255).allow('', null),
  is_active:    Joi.boolean(),
}).min(1);

router.use(authenticate);

router.get('/',           controller.list);
router.post('/',          validate(createSchema), controller.create);
router.put('/:id',        validate(updateSchema), controller.update);
router.delete('/:id',     controller.remove);
router.put('/:id/toggle', controller.toggle);

module.exports = router;
