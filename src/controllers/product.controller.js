const { prisma } = require('../config/database');

async function list(req, res, next) {
  try {
    const { search, categoryId, lowStock, page = 1, limit = 50 } = req.query;
    const where = {
      isActive: true,
      ...(search && { OR: [{ name: { contains: search, mode: 'insensitive' } }, { sku: { contains: search, mode: 'insensitive' } }] }),
      ...(categoryId && { categoryId }),
    };
    const products = await prisma.product.findMany({
      where, include: { category: { select: { id: true, name: true } } },
      orderBy: { name: 'asc' }, skip: (Number(page) - 1) * Number(limit), take: Number(limit),
    });
    const result = lowStock === 'true' ? products.filter(p => p.stockQuantity <= p.lowStockAlert) : products;
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

async function getById(req, res, next) {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: { category: true } });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { name, sku, categoryId, hsnCode, gstRate, mrp, sellingPrice, purchasePrice, stockQuantity = 0, lowStockAlert = 10, unit = 'PCS', notes } = req.body;
    const existing = await prisma.product.findUnique({ where: { sku } });
    if (existing) return res.status(409).json({ success: false, message: `SKU "${sku}" already exists` });
    const product = await prisma.product.create({ data: { name, sku, categoryId, hsnCode, gstRate, mrp, sellingPrice, purchasePrice, stockQuantity, lowStockAlert, unit, notes }, include: { category: true } });
    res.status(201).json({ success: true, data: product });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const { name, categoryId, hsnCode, gstRate, mrp, sellingPrice, purchasePrice, lowStockAlert, unit, notes } = req.body;
    const product = await prisma.product.update({ where: { id: req.params.id }, data: { name, categoryId, hsnCode, gstRate, mrp, sellingPrice, purchasePrice, lowStockAlert, unit, notes }, include: { category: true } });
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
}

async function softDelete(req, res, next) {
  try {
    await prisma.product.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.json({ success: true, message: 'Product deactivated' });
  } catch (err) { next(err); }
}

async function listCategories(req, res, next) {
  try {
    const cats = await prisma.category.findMany({ orderBy: { name: 'asc' } });
    res.json({ success: true, data: cats });
  } catch (err) { next(err); }
}

async function createCategory(req, res, next) {
  try {
    const cat = await prisma.category.create({ data: { name: req.body.name } });
    res.status(201).json({ success: true, data: cat });
  } catch (err) { next(err); }
}

module.exports = { list, getById, create, update, softDelete, listCategories, createCategory };
