const { Router } = require('express');
const productService = require('../services/productService');
const { authenticate, authorize } = require('../middlewares/auth');
const validateId = require('../middlewares/validateId');
const User = require('../models/User');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Controllers', 'ProductController');
const router = Router();

const adminOnly = [authenticate, authorize(User.ROLES.ADMIN)];

/**
 * GET /products?category=&name=
 * Lista produtos (público). Filtros opcionais por categoria e parte do nome.
 */
router.get('/products', (req, res) => {
  const { category, name } = req.query;
  logger.info('GET /products', { category, name });
  const products = productService.list({
    category: typeof category === 'string' ? category : undefined,
    name: typeof name === 'string' ? name : undefined,
  });
  res.status(200).json(products);
});

/**
 * GET /products/:id
 * Detalha um produto (público).
 */
router.get('/products/:id', validateId, (req, res) => {
  logger.info('GET /products/:id', { id: req.params.id });
  res.status(200).json(productService.getById(req.params.id));
});

/**
 * POST /products
 * Cadastra produto (somente admin).
 */
router.post('/products', ...adminOnly, (req, res) => {
  logger.info('POST /products');
  const product = productService.create(req.body);
  res.status(201).json(product);
});

/**
 * PUT /products/:id
 * Atualiza produto (somente admin). Aceita atualização parcial.
 */
router.put('/products/:id', ...adminOnly, validateId, (req, res) => {
  logger.info('PUT /products/:id', { id: req.params.id });
  res.status(200).json(productService.update(req.params.id, req.body));
});

/**
 * DELETE /products/:id
 * Remove produto (somente admin). Compras já feitas não são afetadas.
 */
router.delete('/products/:id', ...adminOnly, validateId, (req, res) => {
  logger.info('DELETE /products/:id', { id: req.params.id });
  productService.remove(req.params.id);
  res.status(204).send();
});

module.exports = router;
