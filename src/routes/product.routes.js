const router = require('express').Router();
const { authenticate, checkRole } = require('../middleware/auth');
const ctrl = require('../controllers/product.controller');

router.use(authenticate);

router.get('/categories', ctrl.listCategories);
router.post('/categories', checkRole(['OWNER', 'MANAGER']), ctrl.createCategory);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', checkRole(['OWNER', 'MANAGER']), ctrl.create);
router.put('/:id', checkRole(['OWNER', 'MANAGER']), ctrl.update);
router.delete('/:id', checkRole(['OWNER']), ctrl.softDelete);

module.exports = router;
