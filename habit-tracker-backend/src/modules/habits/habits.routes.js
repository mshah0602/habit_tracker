const router     = require('express').Router();
const controller = require('./habits.controller');
const authenticate = require('../../middleware/auth');
const validate   = require('../../middleware/validate');
const Joi        = require('joi');

const createSchema = Joi.object({
  title:          Joi.string().max(255).required(),
  description:    Joi.string().allow('', null),
  category_id:    Joi.string().uuid().allow(null),
  frequency_type: Joi.string().valid('daily', 'weekly', 'custom').required(),
  frequency_days: Joi.when('frequency_type', {
    is:        Joi.valid('weekly', 'custom'),
    then:      Joi.array().items(Joi.number().integer().min(0).max(6)).min(1).required(),
    otherwise: Joi.array().items(Joi.number()).allow(null),
  }),
  target_count:   Joi.number().integer().min(1).default(1),
  color:          Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).default('#6366f1'),
  icon:           Joi.string().max(50).allow('', null),
  start_date:     Joi.string().isoDate(),
  end_date:       Joi.string().isoDate().allow(null),
});

const updateSchema = Joi.object({
  title:          Joi.string().max(255),
  description:    Joi.string().allow('', null),
  category_id:    Joi.string().uuid().allow(null),
  frequency_type: Joi.string().valid('daily', 'weekly', 'custom'),
  frequency_days: Joi.array().items(Joi.number().integer().min(0).max(6)).allow(null),
  target_count:   Joi.number().integer().min(1),
  color:          Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/),
  icon:           Joi.string().max(50).allow('', null),
  start_date:     Joi.string().isoDate(),
  end_date:       Joi.string().isoDate().allow(null),
}).min(1);

router.use(authenticate);

// IMPORTANT: /today must come before /:id to avoid route conflict
router.get('/today',       controller.getToday);
router.get('/',            controller.list);
router.post('/',           validate(createSchema), controller.create);
router.get('/:id',         controller.getOne);
router.put('/:id',         validate(updateSchema), controller.update);
router.delete('/:id',      controller.remove);
router.put('/:id/pause',   controller.pauseToggle);

module.exports = router;
