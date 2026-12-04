const { Router } = require('express');
const healthService = require('../services/healthService');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Controllers', 'HealthController');
const router = Router();

/**
 * GET /health
 * 200 quando a API está de pé e saudável; 503 quando alguma verificação falha.
 */
router.get('/health', (req, res) => {
  logger.debug('GET /health');
  const result = healthService.check();
  res.status(result.status === 'healthy' ? 200 : 503).json(result);
});

module.exports = router;
