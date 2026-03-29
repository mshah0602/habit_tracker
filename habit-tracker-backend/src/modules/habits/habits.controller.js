const habitsService = require('./habits.service');

const list = async (req, res, next) => {
  try {
    const data = await habitsService.listHabits(req.user.id, req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const data = await habitsService.createHabit(req.user.id, req.body);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
};

const getToday = async (req, res, next) => {
  try {
    const data = await habitsService.getTodayHabits(req.user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const data = await habitsService.getHabit(req.user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const data = await habitsService.updateHabit(req.user.id, req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await habitsService.deleteHabit(req.user.id, req.params.id);
    res.json({ success: true, data: { message: 'Habit deleted (deactivated) successfully' } });
  } catch (err) { next(err); }
};

const pauseToggle = async (req, res, next) => {
  try {
    const data = await habitsService.togglePause(req.user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

module.exports = { list, create, getToday, getOne, update, remove, pauseToggle };
