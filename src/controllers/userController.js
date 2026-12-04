const { Router } = require('express');
const authService = require('../services/authService');
const { authenticate } = require('../middlewares/auth');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Controllers', 'UserController');
const router = Router();

/**
 * POST /users/register
 * Cadastro público de usuário (perfil customer).
 */
router.post('/users/register', async (req, res) => {
  logger.info('POST /users/register');
  const user = await authService.register(req.body);
  logger.info('Respondendo 201 com usuário criado', { userId: user.id });
  res.status(201).json(user);
});

/**
 * POST /users/login
 * Autentica e devolve o token JWT.
 */
router.post('/users/login', async (req, res) => {
  logger.info('POST /users/login');
  const result = await authService.login(req.body);
  logger.info('Respondendo 200 com token', { userId: result.user.id });
  res.status(200).json(result);
});

/**
 * GET /users/me
 * Dados do usuário autenticado.
 */
router.get('/users/me', authenticate, (req, res) => {
  logger.info('GET /users/me');
  res.status(200).json(req.user);
});

module.exports = router;
