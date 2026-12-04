const memoryDb = require('../database/memoryDb');
const { createLogger } = require('../utils/logger');
const { version } = require('../../package.json');

const logger = createLogger('Services', 'HealthService');

const startedAt = new Date();

/**
 * Verifica a saúde da API: processo no ar e banco em memória respondendo.
 */
function check() {
  const checks = {};

  try {
    checks.database = { status: 'up', records: memoryDb.stats() };
  } catch (err) {
    logger.error('Banco em memória não respondeu', err);
    checks.database = { status: 'down', error: err.message };
  }

  const memory = process.memoryUsage();
  checks.memory = {
    status: 'up',
    rssMB: Math.round((memory.rss / 1024 / 1024) * 100) / 100,
    heapUsedMB: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
  };

  const healthy = Object.values(checks).every((c) => c.status === 'up');
  const result = {
    status: healthy ? 'healthy' : 'unhealthy',
    version,
    timestamp: new Date().toISOString(),
    startedAt: startedAt.toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    checks,
  };

  if (healthy) logger.debug('Health check ok');
  else logger.error('Health check falhou', result);
  return result;
}

module.exports = { check };
