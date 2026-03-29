const checkinsService = require('./checkins.service');

const create = async (req, res, next) => {
  try {
    const data = await checkinsService.createCheckin(req.user.id, req.body);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const data = await checkinsService.updateCheckin(req.user.id, req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    const data = await checkinsService.deleteCheckin(req.user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const listForHabit = async (req, res, next) => {
  try {
    const { checkins, meta } = await checkinsService.listCheckins(req.user.id, req.params.habitId, req.query);
    res.json({ success: true, data: checkins, meta });
  } catch (err) { next(err); }
};

const calendar = async (req, res, next) => {
  try {
    const data = await checkinsService.getCalendar(req.user.id, req.params.habitId, req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

module.exports = { create, update, remove, listForHabit, calendar };
