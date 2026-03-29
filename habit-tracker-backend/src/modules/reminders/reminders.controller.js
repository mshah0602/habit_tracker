const remindersService = require('./reminders.service');

const list = async (req, res, next) => {
  try {
    const data = await remindersService.listReminders(req.user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const data = await remindersService.createReminder(req.user.id, req.body);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const data = await remindersService.updateReminder(req.user.id, req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await remindersService.deleteReminder(req.user.id, req.params.id);
    res.json({ success: true, data: { message: 'Reminder deleted' } });
  } catch (err) { next(err); }
};

const toggle = async (req, res, next) => {
  try {
    const data = await remindersService.toggleReminder(req.user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

module.exports = { list, create, update, remove, toggle };
