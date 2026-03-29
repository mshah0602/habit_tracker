const db = require('../../config/db');
const { NotFoundError } = require('../../middleware/errorHandler');

/**
 * List all categories for a user.
 * @param {string} userId
 * @returns {Promise<object[]>}
 */
const listCategories = async (userId) => {
  const { rows } = await db.query(
    `SELECT c.*, COUNT(h.id)::int AS habit_count
     FROM categories c
     LEFT JOIN habits h ON h.category_id = c.id AND h.is_active = TRUE
     WHERE c.user_id = $1
     GROUP BY c.id
     ORDER BY c.name ASC`,
    [userId],
  );
  return rows;
};

/**
 * Create a new category.
 * @param {string} userId
 * @param {{ name: string, color?: string, icon?: string }} data
 * @returns {Promise<object>}
 */
const createCategory = async (userId, { name, color = '#6366f1', icon }) => {
  const { rows } = await db.query(
    `INSERT INTO categories (user_id, name, color, icon)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [userId, name, color, icon || null],
  );
  return rows[0];
};

/**
 * Update a category.
 * @param {string} userId
 * @param {string} categoryId
 * @param {{ name?: string, color?: string, icon?: string }} data
 * @returns {Promise<object>}
 */
const updateCategory = async (userId, categoryId, data) => {
  const fields = [];
  const values = [];
  let idx = 1;

  if (data.name  !== undefined) { fields.push(`name = $${idx++}`);  values.push(data.name); }
  if (data.color !== undefined) { fields.push(`color = $${idx++}`); values.push(data.color); }
  if (data.icon  !== undefined) { fields.push(`icon = $${idx++}`);  values.push(data.icon); }

  if (fields.length === 0) return getCategory(userId, categoryId);

  values.push(categoryId, userId);
  const { rows } = await db.query(
    `UPDATE categories SET ${fields.join(', ')}
     WHERE id = $${idx} AND user_id = $${idx + 1}
     RETURNING *`,
    values,
  );
  if (!rows[0]) throw NotFoundError('Category not found');
  return rows[0];
};

/**
 * Get a single category (ownership check).
 * @param {string} userId
 * @param {string} categoryId
 * @returns {Promise<object>}
 */
const getCategory = async (userId, categoryId) => {
  const { rows } = await db.query(
    'SELECT * FROM categories WHERE id = $1 AND user_id = $2',
    [categoryId, userId],
  );
  if (!rows[0]) throw NotFoundError('Category not found');
  return rows[0];
};

/**
 * Delete a category. Associated habits become uncategorized (SET NULL).
 * @param {string} userId
 * @param {string} categoryId
 * @returns {Promise<void>}
 */
const deleteCategory = async (userId, categoryId) => {
  const { rowCount } = await db.query(
    'DELETE FROM categories WHERE id = $1 AND user_id = $2',
    [categoryId, userId],
  );
  if (rowCount === 0) throw NotFoundError('Category not found');
};

module.exports = { listCategories, createCategory, updateCategory, deleteCategory, getCategory };
