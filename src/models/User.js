const { createLogger } = require('../utils/logger');

const logger = createLogger('Models', 'User');

const ROLES = Object.freeze({ ADMIN: 'admin', CUSTOMER: 'customer' });
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class User {
  constructor({ id, name, email, passwordHash, role = ROLES.CUSTOMER, createdAt = new Date().toISOString() }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.passwordHash = passwordHash;
    this.role = role;
    this.createdAt = createdAt;
  }

  /** Representação pública: nunca expõe o hash da senha. */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      role: this.role,
      createdAt: this.createdAt,
    };
  }

  static normalizeEmail(email) {
    return typeof email === 'string' ? email.trim().toLowerCase() : email;
  }

  /** Valida os dados de cadastro. Retorna a lista de erros (vazia = válido). */
  static validateRegistration(data = {}) {
    const errors = [];
    const { name, email, password } = data;

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      errors.push({ field: 'name', message: 'Nome é obrigatório e deve ter entre 2 e 100 caracteres' });
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      errors.push({ field: 'email', message: 'E-mail é obrigatório e deve ser válido' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      errors.push({ field: 'password', message: 'Senha é obrigatória e deve ter no mínimo 6 caracteres' });
    }

    if (errors.length) logger.debug('Cadastro de usuário reprovado na validação', { errors });
    return errors;
  }

  /** Valida os dados de login. Retorna a lista de erros (vazia = válido). */
  static validateLogin(data = {}) {
    const errors = [];
    if (typeof data.email !== 'string' || !data.email.trim()) {
      errors.push({ field: 'email', message: 'E-mail é obrigatório' });
    }
    if (typeof data.password !== 'string' || !data.password) {
      errors.push({ field: 'password', message: 'Senha é obrigatória' });
    }

    if (errors.length) logger.debug('Login reprovado na validação', { errors });
    return errors;
  }
}

User.ROLES = ROLES;

module.exports = User;
