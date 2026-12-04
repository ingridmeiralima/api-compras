const config = require('../config');
const { createApp } = require('./app');
const { seed } = require('../database/seed');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Server', 'Bootstrap');

process.on('unhandledRejection', (reason) => {
  logger.error('Promise rejeitada sem tratamento', { error: reason });
});

process.on('uncaughtException', (err) => {
  logger.error('Exceção não capturada; encerrando o processo', { error: err });
  process.exit(1);
});

logger.info('Iniciando API de Compras', { node: process.version, env: process.env.NODE_ENV || 'development' });

seed();

const app = createApp();
const server = app.listen(config.port, () => {
  const baseUrl = `http://localhost:${config.port}`;
  logger.info('API no ar', {
    url: baseUrl,
    swagger: `${baseUrl}/api-docs`,
    health: `${baseUrl}/health`,
    logs: config.log.toFile ? config.log.dir : 'apenas console',
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    logger.error(`Porta ${config.port} já está em uso. Defina outra com a variável PORT.`, { error: err });
  } else {
    logger.error('Falha ao iniciar o servidor', { error: err });
  }
  process.exit(1);
});

function shutdown(signal) {
  logger.info('Encerrando API', { signal });
  server.close(() => {
    logger.info('API encerrada');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
