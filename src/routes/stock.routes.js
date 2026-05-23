const router = require('express').Router();
const { authenticate, checkRole } = require('../middleware/auth');
const { prisma } = require('../config/database');

router.use(authenticate);

// POST /api/v1/stock/adjust/:productId
router.post('/adjust/:productId', checkRole(['OWNER', 'MANAGER']), async (req, res, next) => {
  try {
    const { type, quantity, reason, notes } = req.body;
    if (!type || !quantity || !reason) {
      return res.status(400).json({ success: false, message: 'type, quantity and reason are required' });
    }

    const product = await prisma.product.findUnique({
      where: { id: req.params.productId },
      select: { id: true, name: true, stockQuantity: true },
    });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    const before = product.stockQuantity;
    let after;
    if (type === 'IN')             after = before + Number(quantity);
    else if (type === 'OUT')       after = Math.max(0, before - Number(quantity));
    else                           after = Number(quantity); // ADJUSTMENT = set exact

    await prisma.product.update({ where: { id: product.id }, data: { stockQuantity: after } });
    const movement = await prisma.stockMovement.create({
      data: { productId: product.id, type, quantity: Math.abs(after - before), quantityBefore: before, quantityAfter: after, referenceType: 'adjustment', reason, notes, userId: req.user.id },
    });

    res.json({ success: true, data: { movement, before, after } });
  } catch (err) { next(err); }
});

// GET /api/v1/stock/movements/:productId
router.get('/movements/:productId', async (req, res, next) => {
  try {
    const movements = await prisma.stockMovement.findMany({
      where: { productId: req.params.productId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { createdBy: { select: { name: true } } },
    });
    res.json({ success: true, data: movements });
  } catch (err) { next(err); }
});

module.exports = router;
