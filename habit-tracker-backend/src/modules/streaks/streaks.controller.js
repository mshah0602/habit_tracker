const streaksService = require('./streaks.service');

const getAll = async (req, res, next) => {
  try {
    const data = await streaksService.getAllStreaks(req.user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const data = await streaksService.getHabitStreak(req.user.id, req.params.habitId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const recalculate = async (req, res, next) => {
  try {
    // Verify the habit belongs to the user before recalculating
    const { rows } = await require('../../config/db').query(
      'SELECT id FROM habits WHERE id = $1 AND user_id = $2',
      [req.params.habitId, req.user.id],
    );
    if (!rows[0]) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Habit not found' } });
    }
    const data = await streaksService.recalculateStreak(req.params.habitId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

module.exports = { getAll, getOne, recalculate };
