const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const ctrl = require('../controllers/customer.controller');

router.use(authenticate);

router.get('/', ctrl.list);
router.post('/', ctrl.create);
router.get('/:id', ctrl.getById);
router.put('/:id', ctrl.update);

module.exports = router;
