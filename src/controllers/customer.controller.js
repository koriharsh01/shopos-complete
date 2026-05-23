const { prisma } = require('../config/database');

async function list(req, res, next) {
  try {
    const { search, page = 1, limit = 30 } = req.query;
    const where = {
      isActive: true,
      ...(search && { OR: [{ name: { contains: search, mode: 'insensitive' } }, { phone: { contains: search } }] }),
    };
    const customers = await prisma.customer.findMany({ where, orderBy: { name: 'asc' }, skip: (Number(page) - 1) * Number(limit), take: Number(limit) });
    res.json({ success: true, data: customers });
  } catch (err) { next(err); }
}

async function getById(req, res, next) {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: { invoices: { where: { isCancelled: false }, orderBy: { createdAt: 'desc' }, take: 20 } },
    });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.json({ success: true, data: customer });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const existing = await prisma.customer.findUnique({ where: { phone: req.body.phone } });
    if (existing) return res.status(409).json({ success: false, message: 'Phone already registered' });
    const customer = await prisma.customer.create({ data: req.body });
    res.status(201).json({ success: true, data: customer });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const customer = await prisma.customer.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: customer });
  } catch (err) { next(err); }
}

module.exports = { list, getById, create, update };
