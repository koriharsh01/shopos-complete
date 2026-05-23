require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Users
  const ownerHash = await bcrypt.hash('owner123', 10);
  const owner = await prisma.user.upsert({
    where: { email: 'owner@shopos.in' },
    update: {},
    create: { name: 'Shop Owner', email: 'owner@shopos.in', passwordHash: ownerHash, role: 'OWNER' },
  });

  await prisma.user.upsert({
    where: { email: 'cashier@shopos.in' },
    update: {},
    create: { name: 'Cashier', email: 'cashier@shopos.in', passwordHash: await bcrypt.hash('cashier123', 10), role: 'CASHIER' },
  });

  // Categories
  const cats = ['Grocery', 'Snacks', 'Beverages', 'Dairy', 'Detergent', 'Personal Care'];
  const catMap = {};
  for (const name of cats) {
    const c = await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
    catMap[name] = c.id;
  }

  // Products
  const products = [
    { name: 'Tata Salt 1kg',       sku: 'TSL001', hsnCode: '25010010', gstRate: 5,  mrp: 24,  sellingPrice: 22,  purchasePrice: 16,  stock: 140, alert: 20, cat: 'Grocery' },
    { name: 'Surf Excel 1kg',      sku: 'SXL001', hsnCode: '34029090', gstRate: 18, mrp: 220, sellingPrice: 195, purchasePrice: 145, stock: 28,  alert: 10, cat: 'Detergent' },
    { name: 'Parle-G Biscuits',    sku: 'PLG001', hsnCode: '19053100', gstRate: 0,  mrp: 35,  sellingPrice: 30,  purchasePrice: 23,  stock: 200, alert: 30, cat: 'Snacks' },
    { name: 'Tata Tea Gold 500g',  sku: 'TTG001', hsnCode: '09024090', gstRate: 5,  mrp: 290, sellingPrice: 265, purchasePrice: 198, stock: 34,  alert: 10, cat: 'Beverages' },
    { name: 'Amul Butter 100g',    sku: 'AMB001', hsnCode: '04051000', gstRate: 5,  mrp: 60,  sellingPrice: 55,  purchasePrice: 48,  stock: 8,   alert: 10, cat: 'Dairy' },
    { name: 'Fortune Rice 5kg',    sku: 'FRC001', hsnCode: '10063090', gstRate: 5,  mrp: 350, sellingPrice: 320, purchasePrice: 260, stock: 45,  alert: 10, cat: 'Grocery' },
    { name: 'Colgate 200g',        sku: 'CLG001', hsnCode: '33061000', gstRate: 12, mrp: 99,  sellingPrice: 87,  purchasePrice: 62,  stock: 55,  alert: 15, cat: 'Personal Care' },
    { name: 'Maggi Noodles 70g',   sku: 'MGI001', hsnCode: '19023010', gstRate: 18, mrp: 15,  sellingPrice: 14,  purchasePrice: 10,  stock: 30,  alert: 20, cat: 'Snacks' },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: { name: p.name, sku: p.sku, hsnCode: p.hsnCode, gstRate: p.gstRate, mrp: p.mrp, sellingPrice: p.sellingPrice, purchasePrice: p.purchasePrice, stockQuantity: p.stock, lowStockAlert: p.alert, categoryId: catMap[p.cat] },
    });
  }

  // Sample customer
  await prisma.customer.upsert({
    where: { phone: '+919876543210' },
    update: {},
    create: { name: 'Amit Shah', phone: '+919876543210', stateCode: 'MH', city: 'Mumbai' },
  });

  console.log('✅ Seed complete!');
  console.log('');
  console.log('Login credentials:');
  console.log('  Owner:   owner@shopos.in   / owner123');
  console.log('  Cashier: cashier@shopos.in / cashier123');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
