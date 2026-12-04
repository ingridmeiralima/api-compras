const AppError = require('../utils/AppError');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Middlewares', 'ValidateId');

/**
 * Garante que o parâmetro :id da rota é um inteiro positivo e o converte para número.
 */
function validateId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    logger.warn('Parâmetro id inválido', { id: req.params.id, url: req.originalUrl });
    throw AppError.badRequest('O id deve ser um número inteiro positivo', [
      { field: 'id', message: 'O id deve ser um número inteiro positivo' },
    ]);
  }
  req.params.id = id;
  next();
}

module.exports = validateId;
