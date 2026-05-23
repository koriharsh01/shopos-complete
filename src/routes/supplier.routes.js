const router = require('express').Router();
const { authenticate, checkRole } = require('../middleware/auth');
const ctrl = require('../controllers/supplier.controller');

router.use(authenticate);

router.get('/', ctrl.list);
router.post('/', checkRole(['OWNER', 'MANAGER']), ctrl.create);
router.get('/:id', ctrl.getById);
router.put('/:id', checkRole(['OWNER', 'MANAGER']), ctrl.update);

module.exports = router;
