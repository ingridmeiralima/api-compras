const crypto = require('crypto');
const requestContext = require('../utils/requestContext');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Middlewares', 'RequestLogger');

/**
 * Gera um requestId para cada requisição (ou reaproveita o header X-Request-Id),
 * devolve-o no header da resposta e registra início e fim da requisição.
 * O requestId fica disponível para os logs de todas as camadas.
 */
function requestLogger(req, res, next) {
  const requestId = req.get('X-Request-Id') || crypto.randomUUID();
  const start = process.hrtime.bigint();
  const store = { requestId };

  req.context = store;
  res.set('X-Request-Id', requestId);

  res.on('finish', () => {
    requestContext.run(store, () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
      const meta = {
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
      };
      if (res.statusCode >= 500) logger.error('Requisição finalizada com erro', meta);
      else if (res.statusCode >= 400) logger.warn('Requisição finalizada com falha do cliente', meta);
      else logger.info('Requisição finalizada', meta);
    });
  });

  requestContext.run(store, () => {
    logger.info('Requisição recebida', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    });
    next();
  });
}

/**
 * Reentra no contexto da requisição. Necessário depois de middlewares que leem
 * o corpo da requisição (ex.: express.json), pois os eventos do stream não
 * preservam o contexto assíncrono.
 */
function restoreContext(req, res, next) {
  requestContext.run(req.context || {}, next);
}

module.exports = { requestLogger, restoreContext };
