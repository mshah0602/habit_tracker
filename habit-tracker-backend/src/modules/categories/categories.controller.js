const categoriesService = require('./categories.service');

const list = async (req, res, next) => {
  try {
    const data = await categoriesService.listCategories(req.user.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const data = await categoriesService.createCategory(req.user.id, req.body);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const data = await categoriesService.updateCategory(req.user.id, req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await categoriesService.deleteCategory(req.user.id, req.params.id);
    res.json({ success: true, data: { message: 'Category deleted successfully' } });
  } catch (err) { next(err); }
};

module.exports = { list, create, update, remove };
