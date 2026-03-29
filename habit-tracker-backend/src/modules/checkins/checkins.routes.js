const router     = require('express').Router();
const controller = require('./checkins.controller');
const authenticate = require('../../middleware/auth');
const validate   = require('../../middleware/validate');
const Joi        = require('joi');

const createSchema = Joi.object({
  habit_id:     Joi.string().uuid().required(),
  checked_date: Joi.string().isoDate().required(),
  status:       Joi.string().valid('completed', 'skipped', 'failed').default('completed'),
  note:         Joi.string().max(500).allow('', null),
});

const updateSchema = Joi.object({
  status: Joi.string().valid('completed', 'skipped', 'failed'),
  note:   Joi.string().max(500).allow('', null),
}).min(1);

router.use(authenticate);

router.post('/',                    validate(createSchema), controller.create);
router.put('/:id',                  validate(updateSchema), controller.update);
router.delete('/:id',               controller.remove);
router.get('/habit/:habitId',       controller.listForHabit);
router.get('/calendar/:habitId',    controller.calendar);

module.exports = router;
