const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const userRepository = require('../repositories/userRepository');
const AppError = require('../utils/AppError');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Services', 'AuthService');

function generateToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

/**
 * Cadastra um novo cliente. Pelo cadastro público só é possível criar usuários "customer".
 */
async function register(data) {
  logger.info('Cadastro de usuário solicitado', { email: data?.email });

  const errors = User.validateRegistration(data);
  if (errors.length) {
    logger.warn('Cadastro recusado: dados inválidos', { email: data?.email, errors });
    throw AppError.badRequest('Dados de cadastro inválidos', errors);
  }

  if (userRepository.findByEmail(data.email)) {
    logger.warn('Cadastro recusado: e-mail já cadastrado', { email: data.email });
    throw AppError.conflict('E-mail já cadastrado');
  }

  const passwordHash = await bcrypt.hash(data.password, config.bcryptSaltRounds);
  const user = userRepository.create({
    name: data.name,
    email: data.email,
    passwordHash,
    role: User.ROLES.CUSTOMER,
  });

  logger.info('Usuário cadastrado com sucesso', { userId: user.id });
  return user;
}

/**
 * Autentica o usuário e devolve um token JWT.
 */
async function login(data) {
  logger.info('Login solicitado', { email: data?.email });

  const errors = User.validateLogin(data);
  if (errors.length) {
    logger.warn('Login recusado: dados inválidos', { errors });
    throw AppError.badRequest('Dados de login inválidos', errors);
  }

  const user = userRepository.findByEmail(data.email);
  // Mesma mensagem para e-mail inexistente e senha errada, para não revelar quais e-mails existem.
  if (!user) {
    logger.warn('Login recusado: e-mail não encontrado', { email: data.email });
    throw AppError.unauthorized('E-mail ou senha inválidos');
  }

  const passwordOk = await bcrypt.compare(data.password, user.passwordHash);
  if (!passwordOk) {
    logger.warn('Login recusado: senha incorreta', { userId: user.id });
    throw AppError.unauthorized('E-mail ou senha inválidos');
  }

  const token = generateToken(user);
  logger.info('Login realizado com sucesso', { userId: user.id });
  return { token, tokenType: 'Bearer', expiresIn: config.jwt.expiresIn, user };
}

/**
 * Valida o token JWT e devolve o usuário correspondente.
 */
function verifyToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwt.secret);
  } catch (err) {
    logger.warn('Token rejeitado', { reason: err.name, detail: err.message });
    if (err.name === 'TokenExpiredError') throw AppError.unauthorized('Token expirado');
    throw AppError.unauthorized('Token inválido');
  }

  const user = userRepository.findById(payload.sub);
  if (!user) {
    logger.warn('Token válido, mas usuário não existe mais', { userId: payload.sub });
    throw AppError.unauthorized('Usuário do token não encontrado');
  }

  logger.debug('Token validado', { userId: user.id, role: user.role });
  return user;
}

module.exports = { register, login, verifyToken };
