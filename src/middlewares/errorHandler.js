const AppError = require('../utils/AppError');
const requestContext = require('../utils/requestContext');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Middlewares', 'ErrorHandler');

/** Rota não encontrada (404). Deve ser registrado depois de todos os controllers. */
function notFound(req, res, next) {
  next(AppError.notFound(`Rota ${req.method} ${req.originalUrl} não encontrada`));
}

/**
 * Converte qualquer erro em uma resposta JSON padronizada:
 * { error, message, details?, requestId }
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const requestId = requestContext.get().requestId || req.context?.requestId;

  // JSON mal formatado no corpo da requisição
  if (err.type === 'entity.parse.failed') {
    logger.warn('Corpo da requisição com JSON inválido', { url: req.originalUrl });
    return res.status(400).json({
      error: 'INVALID_JSON',
      message: 'O corpo da requisição não é um JSON válido',
      requestId,
    });
  }

  if (err instanceof AppError) {
    logger.warn('Erro de negócio tratado', {
      status: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
    });
    return res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
      requestId,
    });
  }

  // Erro inesperado: registra o stack completo para investigação.
  logger.error('Erro inesperado', { method: req.method, url: req.originalUrl, error: err });
  return res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Erro interno do servidor. Informe o requestId ao suporte.',
    requestId,
  });
}

module.exports = { notFound, errorHandler };
