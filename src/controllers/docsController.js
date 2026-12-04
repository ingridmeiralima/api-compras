const { Router } = require('express');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('../docs/swagger.json');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Controllers', 'DocsController');
const router = Router();

/**
 * GET /
 * Redireciona a raiz para a documentação.
 */
router.get('/', (req, res) => {
  res.redirect('/api-docs');
});

/**
 * GET /api-docs.json
 * Especificação OpenAPI em JSON (útil para importar no Postman/Insomnia).
 */
router.get('/api-docs.json', (req, res) => {
  logger.debug('GET /api-docs.json');
  res.status(200).json(swaggerDocument);
});

/**
 * GET /api-docs
 * Interface do Swagger UI.
 */
router.use('/api-docs', swaggerUi.serve);
router.get('/api-docs', swaggerUi.setup(swaggerDocument, {
  customSiteTitle: 'API de Compras - Swagger',
  swaggerOptions: { persistAuthorization: true },
}));

module.exports = router;
