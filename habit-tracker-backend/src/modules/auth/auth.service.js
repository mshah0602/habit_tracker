const bcrypt    = require('bcrypt');
const jwt       = require('jsonwebtoken');
const db        = require('../../config/db');
const { NotFoundError } = require('../../middleware/errorHandler');
const emailService = require('../../notifications/email.service');

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS, 10) || 12;

/**
 * Strip password_hash from a user row before returning to client.
 * @param {object} user - Raw DB row
 * @returns {object} Safe user object
 */
const sanitizeUser = (user) => {
  const { password_hash, ...safe } = user;
  return safe;
};

/**
 * Sign a JWT for the given user payload.
 * @param {{ id: string, email: string, name: string }} payload
 * @returns {string} Signed JWT
 */
const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/**
 * Register a new user.
 * @param {{ email: string, password: string, name: string, timezone?: string }} data
 * @returns {Promise<{ user: object, token: string }>}
 */
const register = async ({ email, password, name, timezone = 'UTC' }) => {
  const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const { rows } = await db.query(
    `INSERT INTO users (email, password_hash, name, timezone)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [email.toLowerCase(), password_hash, name, timezone],
  );


  const user  = rows[0];
  const token = signToken({ id: user.id, email: user.email, name: user.name });

  // Fire-and-forget welcome email (non-blocking)
  emailService.sendWelcomeEmail(user).catch((err) => {
    console.error(`[auth] Failed to send welcome email to ${user.email}:`, err.message);
  });

  return { user: sanitizeUser(user), token };
};

/**
 * Login an existing user.
 * @param {{ email: string, password: string }} data
 * @returns {Promise<{ user: object, token: string }>}
 */
const login = async ({ email, password }) => {
  const { rows } = await db.query(
    'SELECT * FROM users WHERE email = $1',
    [email.toLowerCase()],
  );

  const user = rows[0];
  if (!user) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const token = signToken({ id: user.id, email: user.email, name: user.name });
  return { user: sanitizeUser(user), token };
};

/**
 * Get user by ID.
 * @param {string} userId
 * @returns {Promise<object>} Safe user object
 */
const getMe = async (userId) => {
  const { rows } = await db.query(
    'SELECT * FROM users WHERE id = $1',
    [userId],
  );
  if (!rows[0]) throw NotFoundError('User not found');
  return sanitizeUser(rows[0]);
};

/**
 * Update user profile (name, timezone).
 * @param {string} userId
 * @param {{ name?: string, timezone?: string }} data
 * @returns {Promise<object>} Updated safe user object
 */
const updateMe = async (userId, data) => {
  const fields = [];
  const values = [];
  let idx = 1;

  if (data.name !== undefined)     { fields.push(`name = $${idx++}`);     values.push(data.name); }
  if (data.timezone !== undefined) { fields.push(`timezone = $${idx++}`); values.push(data.timezone); }

  if (fields.length === 0) {
    return getMe(userId);
  }

  values.push(userId);
  const { rows } = await db.query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values,
  );
  return sanitizeUser(rows[0]);
};

/**
 * Change the authenticated user's password.
 * @param {string} userId
 * @param {{ currentPassword: string, newPassword: string }} data
 * @returns {Promise<void>}
 */
const changePassword = async (userId, { currentPassword, newPassword }) => {
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
  const user = rows[0];
  if (!user) throw NotFoundError('User not found');

  const valid = await bcrypt.compare(currentPassword, user.password_hash);
  if (!valid) {
    const err = new Error('Current password is incorrect');
    err.status = 401;
    throw err;
  }

  const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, userId]);
};

module.exports = { register, login, getMe, updateMe, changePassword };
