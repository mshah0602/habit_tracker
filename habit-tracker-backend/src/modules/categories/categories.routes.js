const router     = require('express').Router();
const controller = require('./categories.controller');
const authenticate = require('../../middleware/auth');
const validate   = require('../../middleware/validate');
const Joi        = require('joi');

const categorySchema = Joi.object({
  name:  Joi.string().min(1).max(100).required(),
  color: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).default('#6366f1'),
  icon:  Joi.string().max(50).allow('', null),
});

const updateSchema = Joi.object({
  name:  Joi.string().min(1).max(100),
  color: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/),
  icon:  Joi.string().max(50).allow('', null),
}).min(1);

router.use(authenticate);

router.get('/',    controller.list);
router.post('/',   validate(categorySchema),  controller.create);
router.put('/:id', validate(updateSchema),    controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
