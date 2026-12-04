const { db, nextId } = require('../database/memoryDb');
const Product = require('../models/Product');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Repositories', 'ProductRepository');

/**
 * @param {{ category?: string, name?: string }} filters
 */
function findAll(filters = {}) {
  let result = [...db.products];
  if (filters.category) {
    const category = filters.category.toLowerCase();
    result = result.filter((p) => p.category.toLowerCase() === category);
  }
  if (filters.name) {
    const name = filters.name.toLowerCase();
    result = result.filter((p) => p.name.toLowerCase().includes(name));
  }
  logger.debug('Listando produtos', { filters, total: result.length });
  return result;
}

function findById(id) {
  const product = db.products.find((p) => p.id === id) || null;
  logger.debug('Busca de produto por id', { id, found: Boolean(product) });
  return product;
}

function create(data) {
  const product = new Product({
    id: nextId('products'),
    name: data.name.trim(),
    description: data.description ?? '',
    category: data.category ? data.category.trim() : undefined,
    price: data.price,
    stock: data.stock,
  });
  db.products.push(product);
  logger.info('Produto inserido', { id: product.id, name: product.name });
  return product;
}

function update(id, changes) {
  const product = db.products.find((p) => p.id === id);
  if (!product) {
    logger.warn('Tentativa de atualizar produto inexistente', { id });
    return null;
  }
  const allowed = ['name', 'description', 'category', 'price', 'stock'];
  allowed.forEach((field) => {
    if (changes[field] !== undefined) {
      product[field] = typeof changes[field] === 'string' ? changes[field].trim() : changes[field];
    }
  });
  product.updatedAt = new Date().toISOString();
  logger.info('Produto atualizado', { id, fields: Object.keys(changes).filter((f) => allowed.includes(f)) });
  return product;
}

function remove(id) {
  const index = db.products.findIndex((p) => p.id === id);
  if (index === -1) {
    logger.warn('Tentativa de remover produto inexistente', { id });
    return false;
  }
  db.products.splice(index, 1);
  logger.info('Produto removido', { id });
  return true;
}

function decreaseStock(id, quantity) {
  const product = db.products.find((p) => p.id === id);
  const before = product.stock;
  product.stock -= quantity;
  product.updatedAt = new Date().toISOString();
  logger.info('Estoque baixado', { id, quantity, before, after: product.stock });
  return product;
}

module.exports = { findAll, findById, create, update, remove, decreaseStock };
