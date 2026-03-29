const router     = require('express').Router();
const controller = require('./streaks.controller');
const authenticate = require('../../middleware/auth');

router.use(authenticate);

router.get('/',                      controller.getAll);
router.get('/:habitId',              controller.getOne);
router.post('/recalculate/:habitId', controller.recalculate);

module.exports = router;
