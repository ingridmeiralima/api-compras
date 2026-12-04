const { db, nextId } = require('../database/memoryDb');
const Purchase = require('../models/Purchase');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Repositories', 'PurchaseRepository');

function findAll() {
  logger.debug('Listando todas as compras', { total: db.purchases.length });
  return [...db.purchases];
}

function findByUserId(userId) {
  const result = db.purchases.filter((p) => p.userId === userId);
  logger.debug('Listando compras do usuário', { userId, total: result.length });
  return result;
}

function findById(id) {
  const purchase = db.purchases.find((p) => p.id === id) || null;
  logger.debug('Busca de compra por id', { id, found: Boolean(purchase) });
  return purchase;
}

function create({ userId, items, paymentMethod, createdAt }) {
  const purchase = new Purchase({
    id: nextId('purchases'),
    userId,
    items,
    paymentMethod,
    createdAt,
  });
  db.purchases.push(purchase);
  logger.info('Compra inserida', { id: purchase.id, userId, total: purchase.total, items: items.length });
  return purchase;
}

module.exports = { findAll, findByUserId, findById, create };
