const { createLogger } = require('../utils/logger');

const logger = createLogger('Models', 'Product');

class Product {
  constructor({ id, name, description = '', category = 'geral', price, stock, createdAt = new Date().toISOString(), updatedAt }) {
    this.id = id;
    this.name = name;
    this.description = description;
    this.category = category;
    this.price = price;
    this.stock = stock;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt || createdAt;
  }

  /**
   * Valida dados de produto.
   * @param {object} data
   * @param {{ partial?: boolean }} options partial=true para atualizações (campos opcionais)
   * @returns {Array<{field: string, message: string}>}
   */
  static validate(data = {}, { partial = false } = {}) {
    const errors = [];
    const has = (field) => data[field] !== undefined;

    if (!partial || has('name')) {
      if (typeof data.name !== 'string' || data.name.trim().length < 2 || data.name.trim().length > 120) {
        errors.push({ field: 'name', message: 'Nome é obrigatório e deve ter entre 2 e 120 caracteres' });
      }
    }
    if (has('description') && typeof data.description !== 'string') {
      errors.push({ field: 'description', message: 'Descrição deve ser um texto' });
    }
    if (has('category') && (typeof data.category !== 'string' || !data.category.trim())) {
      errors.push({ field: 'category', message: 'Categoria deve ser um texto não vazio' });
    }
    if (!partial || has('price')) {
      if (typeof data.price !== 'number' || !Number.isFinite(data.price) || data.price <= 0) {
        errors.push({ field: 'price', message: 'Preço é obrigatório e deve ser um número maior que zero' });
      }
    }
    if (!partial || has('stock')) {
      if (!Number.isInteger(data.stock) || data.stock < 0) {
        errors.push({ field: 'stock', message: 'Estoque é obrigatório e deve ser um inteiro maior ou igual a zero' });
      }
    }
    if (partial && !['name', 'description', 'category', 'price', 'stock'].some(has)) {
      errors.push({ field: 'body', message: 'Informe ao menos um campo para atualizar' });
    }

    if (errors.length) logger.debug('Produto reprovado na validação', { partial, errors });
    return errors;
  }
}

module.exports = Product;
