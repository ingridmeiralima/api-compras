const express = require('express');
const { requestLogger, restoreContext } = require('../middlewares/requestLogger');
const { notFound, errorHandler } = require('../middlewares/errorHandler');
const healthController = require('../controllers/healthController');
const docsController = require('../controllers/docsController');
const userController = require('../controllers/userController');
const productController = require('../controllers/productController');
const purchaseController = require('../controllers/purchaseController');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Server', 'App');

/**
 * Monta a aplicação Express. As rotas e verbos ficam registrados nos próprios
 * controllers; aqui apenas os controllers são plugados na aplicação.
 */
function createApp() {
  const app = express();

  app.disable('x-powered-by');

  app.use(requestLogger);
  app.use(express.json({ limit: '100kb' }));
  app.use(restoreContext);

  const controllers = [
    ['HealthController', healthController],
    ['DocsController', docsController],
    ['UserController', userController],
    ['ProductController', productController],
    ['PurchaseController', purchaseController],
  ];
  controllers.forEach(([name, router]) => {
    app.use(router);
    logger.debug('Controller registrado', { controller: name });
  });

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
