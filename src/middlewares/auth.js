const authService = require('../services/authService');
const AppError = require('../utils/AppError');
const requestContext = require('../utils/requestContext');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Middlewares', 'Auth');

/**
 * Exige um token JWT válido no header Authorization: Bearer <token>.
 * Em caso de sucesso, coloca o usuário autenticado em req.user.
 */
function authenticate(req, res, next) {
  const header = req.get('Authorization');

  if (!header) {
    logger.warn('Requisição sem header Authorization', { url: req.originalUrl });
    throw AppError.unauthorized('Token não informado. Use o header Authorization: Bearer <token>');
  }

  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    logger.warn('Header Authorization mal formatado', { url: req.originalUrl });
    throw AppError.unauthorized('Formato do token inválido. Use: Bearer <token>');
  }

  const user = authService.verifyToken(token);
  req.user = user;
  requestContext.set('userId', user.id);
  logger.debug('Usuário autenticado', { userId: user.id, role: user.role });
  next();
}

/**
 * Exige que o usuário autenticado tenha um dos perfis informados.
 * Deve ser usado depois de authenticate.
 */
function authorize(...roles) {
  return function authorizeRole(req, res, next) {
    if (!roles.includes(req.user.role)) {
      logger.warn('Acesso negado por perfil', { userId: req.user.id, role: req.user.role, required: roles });
      throw AppError.forbidden('Você não tem permissão para acessar este recurso');
    }
    next();
  };
}

module.exports = { authenticate, authorize };
