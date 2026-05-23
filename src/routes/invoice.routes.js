const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const ctrl = require('../controllers/invoice.controller');

router.use(authenticate);

router.get('/', ctrl.list);
router.post('/', ctrl.create);
router.get('/:id', ctrl.getById);

module.exports = router;
