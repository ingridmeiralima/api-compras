const { Router } = require('express');
const purchaseService = require('../services/purchaseService');
const { authenticate } = require('../middlewares/auth');
const validateId = require('../middlewares/validateId');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Controllers', 'PurchaseController');
const router = Router();

/**
 * POST /purchases
 * Realiza uma compra para o usuário autenticado.
 */
router.post('/purchases', authenticate, (req, res) => {
  logger.info('POST /purchases');
  const purchase = purchaseService.create(req.user, req.body);
  logger.info('Respondendo 201 com compra criada', { purchaseId: purchase.id });
  res.status(201).json(purchase);
});

/**
 * GET /purchases
 * Lista as compras do usuário autenticado (admin vê todas).
 */
router.get('/purchases', authenticate, (req, res) => {
  logger.info('GET /purchases');
  res.status(200).json(purchaseService.list(req.user));
});

/**
 * GET /purchases/:id
 * Detalha uma compra do usuário autenticado (admin vê qualquer uma).
 */
router.get('/purchases/:id', authenticate, validateId, (req, res) => {
  logger.info('GET /purchases/:id', { id: req.params.id });
  res.status(200).json(purchaseService.getById(req.user, req.params.id));
});

module.exports = router;
