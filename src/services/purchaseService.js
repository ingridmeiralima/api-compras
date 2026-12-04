const Purchase = require('../models/Purchase');
const User = require('../models/User');
const productRepository = require('../repositories/productRepository');
const purchaseRepository = require('../repositories/purchaseRepository');
const AppError = require('../utils/AppError');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Services', 'PurchaseService');

/**
 * Realiza uma compra para o usuário autenticado.
 * Regras:
 *  - todos os produtos devem existir;
 *  - todos os produtos devem ter estoque suficiente;
 *  - a validação é feita para todos os itens ANTES de baixar o estoque,
 *    então uma compra com qualquer item inválido não altera nada.
 */
function create(user, data) {
  logger.info('Compra solicitada', { userId: user.id, items: data?.items?.length, paymentMethod: data?.paymentMethod });

  const errors = Purchase.validate(data);
  if (errors.length) {
    logger.warn('Compra recusada: dados inválidos', { userId: user.id, errors });
    throw AppError.badRequest('Dados da compra inválidos', errors);
  }

  const notFound = [];
  const outOfStock = [];
  const resolved = data.items.map(({ productId, quantity }) => {
    const product = productRepository.findById(productId);
    if (!product) {
      notFound.push({ productId, message: 'Produto não encontrado' });
    } else if (product.stock < quantity) {
      outOfStock.push({
        productId,
        productName: product.name,
        requested: quantity,
        available: product.stock,
        message: 'Estoque insuficiente',
      });
    }
    return { product, quantity };
  });

  if (notFound.length) {
    logger.warn('Compra recusada: produto(s) inexistente(s)', { userId: user.id, notFound });
    throw AppError.notFound('Um ou mais produtos não foram encontrados', notFound);
  }
  if (outOfStock.length) {
    logger.warn('Compra recusada: estoque insuficiente', { userId: user.id, outOfStock });
    throw AppError.unprocessable('Estoque insuficiente para um ou mais produtos', outOfStock);
  }

  const items = resolved.map(({ product, quantity }) => Purchase.buildItem(product, quantity));
  resolved.forEach(({ product, quantity }) => productRepository.decreaseStock(product.id, quantity));

  const purchase = purchaseRepository.create({ userId: user.id, items, paymentMethod: data.paymentMethod });
  logger.info('Compra realizada com sucesso', { purchaseId: purchase.id, total: purchase.total });
  return purchase;
}

/** Administrador vê todas as compras; cliente vê apenas as próprias. */
function list(user) {
  logger.info('Listagem de compras solicitada', { userId: user.id, role: user.role });
  return user.role === User.ROLES.ADMIN
    ? purchaseRepository.findAll()
    : purchaseRepository.findByUserId(user.id);
}

function getById(user, id) {
  logger.info('Consulta de compra solicitada', { userId: user.id, purchaseId: id });
  const purchase = purchaseRepository.findById(id);

  // Cliente que tenta ver compra de outra pessoa recebe 404 para não revelar que ela existe.
  if (!purchase || (user.role !== User.ROLES.ADMIN && purchase.userId !== user.id)) {
    logger.warn('Compra não encontrada ou de outro usuário', { purchaseId: id, exists: Boolean(purchase) });
    throw AppError.notFound('Compra não encontrada');
  }
  return purchase;
}

module.exports = { create, list, getById };
