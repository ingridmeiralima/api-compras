const path = require('path');

/**
 * Configurações centrais da aplicação.
 * Todos os valores podem ser sobrescritos por variáveis de ambiente.
 */
const config = {
  port: Number(process.env.PORT) || 3000,
  jwt: {
    secret: process.env.JWT_SECRET || 'compras-api-segredo-de-desenvolvimento',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  bcryptSaltRounds: 8,
  log: {
    level: (process.env.LOG_LEVEL || 'debug').toLowerCase(),
    dir: process.env.LOG_DIR || path.resolve(__dirname, '..', '..', 'logs'),
    toFile: process.env.LOG_TO_FILE !== 'false',
  },
};

module.exports = config;
