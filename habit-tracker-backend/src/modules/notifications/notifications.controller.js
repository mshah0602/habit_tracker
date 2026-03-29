const notifService = require('./notifications.service');

/**
 * GET /api/notifications/preferences
 */
const getPreferences = async (req, res, next) => {
  try {
    const data = await notifService.getPreferences(req.user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

/**
 * PUT /api/notifications/preferences
 */
const updatePreferences = async (req, res, next) => {
  try {
    const data = await notifService.updatePreferences(req.user.id, req.body);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

/**
 * GET /api/notifications/log
 */
const getLog = async (req, res, next) => {
  try {
    const data = await notifService.getNotificationLog(req.user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

module.exports = { getPreferences, updatePreferences, getLog };
