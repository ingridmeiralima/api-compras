const Product = require('../models/Product');
const productRepository = require('../repositories/productRepository');
const AppError = require('../utils/AppError');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Services', 'ProductService');

function list(filters = {}) {
  logger.info('Listagem de produtos solicitada', { filters });
  return productRepository.findAll(filters);
}

function getById(id) {
  logger.info('Consulta de produto solicitada', { id });
  const product = productRepository.findById(id);
  if (!product) {
    logger.warn('Produto não encontrado', { id });
    throw AppError.notFound('Produto não encontrado');
  }
  return product;
}

function create(data) {
  logger.info('Criação de produto solicitada', { name: data?.name });
  const errors = Product.validate(data);
  if (errors.length) {
    logger.warn('Criação de produto recusada: dados inválidos', { errors });
    throw AppError.badRequest('Dados do produto inválidos', errors);
  }
  const product = productRepository.create(data);
  logger.info('Produto criado com sucesso', { id: product.id });
  return product;
}

function update(id, data) {
  logger.info('Atualização de produto solicitada', { id });
  getById(id);

  const errors = Product.validate(data, { partial: true });
  if (errors.length) {
    logger.warn('Atualização de produto recusada: dados inválidos', { id, errors });
    throw AppError.badRequest('Dados do produto inválidos', errors);
  }
  const product = productRepository.update(id, data);
  logger.info('Produto atualizado com sucesso', { id });
  return product;
}

function remove(id) {
  logger.info('Remoção de produto solicitada', { id });
  getById(id);
  productRepository.remove(id);
  logger.info('Produto removido com sucesso', { id });
}

module.exports = { list, getById, create, update, remove };
