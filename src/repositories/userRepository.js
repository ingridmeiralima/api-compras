const { db, nextId } = require('../database/memoryDb');
const User = require('../models/User');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Repositories', 'UserRepository');

function findAll() {
  logger.debug('Listando usuários', { total: db.users.length });
  return [...db.users];
}

function findById(id) {
  const user = db.users.find((u) => u.id === id) || null;
  logger.debug('Busca de usuário por id', { id, found: Boolean(user) });
  return user;
}

function findByEmail(email) {
  const normalized = User.normalizeEmail(email);
  const user = db.users.find((u) => u.email === normalized) || null;
  logger.debug('Busca de usuário por e-mail', { email: normalized, found: Boolean(user) });
  return user;
}

function create({ name, email, passwordHash, role }) {
  const user = new User({
    id: nextId('users'),
    name: name.trim(),
    email: User.normalizeEmail(email),
    passwordHash,
    role,
  });
  db.users.push(user);
  logger.info('Usuário inserido', { id: user.id, email: user.email, role: user.role });
  return user;
}

module.exports = { findAll, findById, findByEmail, create };
