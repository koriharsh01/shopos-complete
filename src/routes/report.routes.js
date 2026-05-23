const router = require('express').Router();
const { authenticate, checkRole } = require('../middleware/auth');
const ctrl = require('../controllers/report.controller');

router.use(authenticate);
router.use(checkRole(['OWNER', 'MANAGER']));

router.get('/dashboard', ctrl.dashboard);
router.get('/sales', ctrl.salesReport);

module.exports = router;
