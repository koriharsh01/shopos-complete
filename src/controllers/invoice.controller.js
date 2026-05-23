const { prisma } = require('../config/database');

const SHOP_STATE = process.env.SHOP_STATE_CODE || 'MP';

function r2(n) { return Math.round(Number(n) * 100) / 100; }

function calcGST(items, customerState) {
  const inter = customerState !== SHOP_STATE;
  let subtotal = 0, cgst = 0, sgst = 0, igst = 0;
  const lines = items.map(({ product, quantity, discountPct = 0 }) => {
    const gross = Number(product.sellingPrice) * Number(quantity);
    const disc = gross * discountPct / 100;
    const grossAfterDisc = gross - disc;
    const taxable = r2(grossAfterDisc / (1 + Number(product.gstRate) / 100));
    const gstAmt = r2(grossAfterDisc - taxable);
    const lineCgst = inter ? 0 : r2(gstAmt / 2);
    const lineSgst = inter ? 0 : r2(gstAmt / 2);
    const lineIgst = inter ? gstAmt : 0;
    subtotal += taxable; cgst += lineCgst; sgst += lineSgst; igst += lineIgst;
    return { product, quantity, discountPct, taxableValue: taxable, cgst: lineCgst, sgst: lineSgst, igst: lineIgst, lineTotal: r2(taxable + lineCgst + lineSgst + lineIgst) };
  });
  const grandBefore = r2(subtotal + cgst + sgst + igst);
  const roundOff = r2(Math.round(grandBefore) - grandBefore);
  return { lines, subtotal: r2(subtotal), cgst: r2(cgst), sgst: r2(sgst), igst: r2(igst), roundOff, grandTotal: r2(grandBefore + roundOff) };
}

async function getNextNumber() {
  const last = await prisma.invoice.findFirst({ orderBy: { createdAt: 'desc' } });
  const year = new Date().getFullYear();
  const num = last ? parseInt(last.invoiceNumber.split('-').pop()) + 1 : 1;
  return `INV-${year}-${String(num).padStart(4, '0')}`;
}

async function create(req, res, next) {
  try {
    const { customerId, items, paymentMethod = 'CASH', notes } = req.body;
    if (!items || !items.length) return res.status(400).json({ success: false, message: 'At least one item required' });

    let customerState = SHOP_STATE;
    if (customerId) {
      const cust = await prisma.customer.findUnique({ where: { id: customerId }, select: { stateCode: true } });
      if (!cust) return res.status(404).json({ success: false, message: 'Customer not found' });
      customerState = cust.stateCode;
    }

    const productIds = items.map(i => i.productId);
    const products = await prisma.product.findMany({ where: { id: { in: productIds }, isActive: true } });
    if (products.length !== productIds.length) return res.status(404).json({ success: false, message: 'One or more products not found' });
    const productMap = Object.fromEntries(products.map(p => [p.id, p]));

    const itemsForCalc = items.map(i => ({ product: productMap[i.productId], quantity: i.quantity, discountPct: i.discountPct || 0 }));
    const totals = calcGST(itemsForCalc, customerState);
    const invoiceNumber = await getNextNumber();

    const invoice = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.create({
        data: {
          invoiceNumber, customerId: customerId || null, userId: req.user.id,
          subtotal: totals.subtotal, cgstAmount: totals.cgst, sgstAmount: totals.sgst,
          igstAmount: totals.igst, roundOff: totals.roundOff, totalAmount: totals.grandTotal,
          paymentMethod, paymentStatus: paymentMethod === 'KHATA' ? 'PENDING' : 'PAID', notes,
          items: {
            create: totals.lines.map(l => ({
              productId: l.product.id, quantity: l.quantity,
              unitPrice: l.product.sellingPrice, hsnCode: l.product.hsnCode,
              gstRate: l.product.gstRate, taxableValue: l.taxableValue,
              cgst: l.cgst, sgst: l.sgst, igst: l.igst, lineTotal: l.lineTotal,
            })),
          },
        },
        include: { items: true, customer: true },
      });

      for (const line of totals.lines) {
        const p = await tx.product.findUnique({ where: { id: line.product.id }, select: { stockQuantity: true, name: true } });
        if (p.stockQuantity < Number(line.quantity)) throw new Error(`Insufficient stock for "${p.name}"`);
        await tx.product.update({ where: { id: line.product.id }, data: { stockQuantity: { decrement: Number(line.quantity) } } });
        await tx.stockMovement.create({ data: { productId: line.product.id, type: 'OUT', quantity: line.quantity, quantityBefore: p.stockQuantity, quantityAfter: p.stockQuantity - Number(line.quantity), referenceId: inv.id, referenceType: 'sale', reason: 'Sale', userId: req.user.id } });
      }

      if (customerId) {
        await tx.customer.update({ where: { id: customerId }, data: { loyaltyPoints: { increment: Math.floor(totals.grandTotal / 10) }, ...(paymentMethod === 'KHATA' ? { outstandingBal: { increment: totals.grandTotal } } : {}) } });
      }

      return inv;
    });

    res.status(201).json({ success: true, data: invoice });
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const { page = 1, limit = 20, customerId } = req.query;
    const invoices = await prisma.invoice.findMany({
      where: { isCancelled: false, ...(customerId && { customerId }) },
      include: { customer: { select: { name: true, phone: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit), take: Number(limit),
    });
    res.json({ success: true, data: invoices });
  } catch (err) { next(err); }
}

async function getById(req, res, next) {
  try {
    const invoice = await prisma.invoice.findUnique({ where: { id: req.params.id }, include: { items: { include: { product: { select: { name: true, sku: true } } } }, customer: true, createdBy: { select: { name: true } } } });
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, data: invoice });
  } catch (err) { next(err); }
}

module.exports = { create, list, getById };
