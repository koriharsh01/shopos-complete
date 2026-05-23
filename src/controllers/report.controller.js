const { prisma } = require('../config/database');

async function dashboard(req, res, next) {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const [sales, outOfStock, khata] = await Promise.all([
      prisma.invoice.aggregate({ where: { isCancelled: false, createdAt: { gte: today, lt: tomorrow } }, _sum: { totalAmount: true }, _count: { id: true } }),
      prisma.product.count({ where: { isActive: true, stockQuantity: 0 } }),
      prisma.customer.aggregate({ _sum: { outstandingBal: true } }),
    ]);
    res.json({ success: true, data: { todayRevenue: Number(sales._sum.totalAmount || 0), todayInvoices: sales._count.id, outOfStock, totalKhata: Number(khata._sum.outstandingBal || 0) } });
  } catch (err) { next(err); }
}

async function salesReport(req, res, next) {
  try {
    const { from, to } = req.query;
    const fromDate = from ? new Date(from) : new Date(new Date().setDate(1));
    const toDate = to ? new Date(to + 'T23:59:59') : new Date();
    const invoices = await prisma.invoice.findMany({ where: { isCancelled: false, createdAt: { gte: fromDate, lte: toDate } } });
    const totals = invoices.reduce((acc, inv) => ({
      revenue: acc.revenue + Number(inv.totalAmount),
      gst: acc.gst + Number(inv.cgstAmount) + Number(inv.sgstAmount) + Number(inv.igstAmount),
      count: acc.count + 1,
    }), { revenue: 0, gst: 0, count: 0 });
    res.json({ success: true, data: { period: { from: fromDate, to: toDate }, totals } });
  } catch (err) { next(err); }
}

module.exports = { dashboard, salesReport };
