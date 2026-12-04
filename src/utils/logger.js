const fs = require('fs');
const path = require('path');
const config = require('../config');
const requestContext = require('./requestContext');

/**
 * Logger por camada.
 *
 * Cada evento é escrito:
 *  - no console, em formato legível;
 *  - em logs/app.log (todas as camadas), em JSON por linha;
 *  - em logs/<camada>.log (ex.: logs/services.log), em JSON por linha.
 *
 * Todo evento carrega o requestId da requisição em andamento (quando houver),
 * permitindo seguir uma requisição por todas as camadas.
 */

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const minLevel = LEVELS[config.log.level] ?? LEVELS.debug;

// Campos que nunca devem ir para o log.
const SENSITIVE_KEYS = ['password', 'passwordHash', 'token', 'authorization'];

if (config.log.toFile) {
  fs.mkdirSync(config.log.dir, { recursive: true });
}

function sanitize(value, depth = 0) {
  if (value === null || typeof value !== 'object' || depth > 5) return value;
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (Array.isArray(value)) return value.map((item) => sanitize(item, depth + 1));

  const result = {};
  for (const [key, val] of Object.entries(value)) {
    result[key] = SENSITIVE_KEYS.includes(key) ? '[OCULTO]' : sanitize(val, depth + 1);
  }
  return result;
}

function writeToFile(fileName, line) {
  if (!config.log.toFile) return;
  try {
    fs.appendFileSync(path.join(config.log.dir, fileName), line + '\n');
  } catch (err) {
    // Falha ao gravar log não pode derrubar a aplicação.
    console.error(`[logger] falha ao gravar ${fileName}: ${err.message}`);
  }
}

function write(level, layer, component, message, meta) {
  if (LEVELS[level] < minLevel) return;

  const { requestId, userId } = requestContext.get();
  const entry = {
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(),
    layer,
    component,
    requestId,
    userId,
    message,
    ...(meta !== undefined ? { meta: sanitize(meta) } : {}),
  };

  const ctx = [requestId && `req=${requestId}`, userId && `user=${userId}`]
    .filter(Boolean)
    .join(' ');
  const metaText = entry.meta !== undefined ? ` ${JSON.stringify(entry.meta)}` : '';
  const consoleLine = `${entry.timestamp} ${entry.level.padEnd(5)} [${layer}:${component}]${ctx ? ` (${ctx})` : ''} ${message}${metaText}`;

  if (level === 'error') console.error(consoleLine);
  else if (level === 'warn') console.warn(consoleLine);
  else console.log(consoleLine);

  const jsonLine = JSON.stringify(entry);
  writeToFile('app.log', jsonLine);
  writeToFile(`${layer.toLowerCase()}.log`, jsonLine);
}

/**
 * Cria um logger para um componente de uma camada.
 * @param {string} layer Server | Controllers | Middlewares | Services | Models | Repositories | Database
 * @param {string} component Nome do arquivo/módulo (ex.: PurchaseService)
 */
function createLogger(layer, component) {
  return {
    debug: (message, meta) => write('debug', layer, component, message, meta),
    info: (message, meta) => write('info', layer, component, message, meta),
    warn: (message, meta) => write('warn', layer, component, message, meta),
    error: (message, meta) => write('error', layer, component, message, meta),
  };
}

module.exports = { createLogger };
