const { prisma } = require('../config/database');

async function list(req, res, next) {
  try {
    const { search } = req.query;
    const suppliers = await prisma.supplier.findMany({
      where: { isActive: true, ...(search && { OR: [{ name: { contains: search, mode: 'insensitive' } }, { phone: { contains: search } }] }) },
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, data: suppliers });
  } catch (err) { next(err); }
}

async function getById(req, res, next) {
  try {
    const supplier = await prisma.supplier.findUnique({ where: { id: req.params.id } });
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    res.json({ success: true, data: supplier });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const supplier = await prisma.supplier.create({ data: req.body });
    res.status(201).json({ success: true, data: supplier });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const supplier = await prisma.supplier.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: supplier });
  } catch (err) { next(err); }
}

module.exports = { list, getById, create, update };
