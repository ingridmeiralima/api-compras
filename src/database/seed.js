const bcrypt = require('bcryptjs');
const config = require('../config');
const memoryDb = require('./memoryDb');
const userRepository = require('../repositories/userRepository');
const productRepository = require('../repositories/productRepository');
const purchaseRepository = require('../repositories/purchaseRepository');
const Purchase = require('../models/Purchase');
const User = require('../models/User');
const { createLogger } = require('../utils/logger');

const logger = createLogger('Database', 'Seed');

/** Usuários de teste (senha em texto aqui apenas para documentação; o banco guarda só o hash). */
const TEST_USERS = [
  { name: 'Administrador', email: 'admin@compras.com', password: 'Admin@123', role: User.ROLES.ADMIN },
  { name: 'Maria Silva', email: 'maria@compras.com', password: 'Maria@123', role: User.ROLES.CUSTOMER },
  { name: 'João Souza', email: 'joao@compras.com', password: 'Joao@123', role: User.ROLES.CUSTOMER },
];

const TEST_PRODUCTS = [
  { name: 'Arroz Integral 1kg', description: 'Arroz integral tipo 1', category: 'alimentos', price: 8.9, stock: 100 },
  { name: 'Feijão Carioca 1kg', description: 'Feijão carioca tipo 1', category: 'alimentos', price: 7.5, stock: 80 },
  { name: 'Café Torrado 500g', description: 'Café torrado e moído', category: 'alimentos', price: 18.9, stock: 50 },
  { name: 'Leite Integral 1L', description: 'Leite UHT integral', category: 'bebidas', price: 5.49, stock: 120 },
  { name: 'Suco de Laranja 1L', description: 'Suco natural integral', category: 'bebidas', price: 9.99, stock: 40 },
  { name: 'Detergente 500ml', description: 'Detergente neutro', category: 'limpeza', price: 2.79, stock: 200 },
  { name: 'Sabão em Pó 1kg', description: 'Sabão em pó multiação', category: 'limpeza', price: 15.9, stock: 30 },
  { name: 'Papel Higiênico 12un', description: 'Folha dupla, 12 rolos', category: 'higiene', price: 21.9, stock: 3 },
  { name: 'Creme Dental 90g', description: 'Proteção anticáries', category: 'higiene', price: 4.99, stock: 0 },
];

/** Compras de teste: [e-mail do comprador, forma de pagamento, [[id do produto, quantidade], ...], data]. */
const TEST_PURCHASES = [
  ['maria@compras.com', 'pix', [[1, 2], [2, 1], [4, 6]], '2026-11-20T14:30:00.000Z'],
  ['maria@compras.com', 'credit_card', [[3, 1], [6, 3]], '2026-11-25T10:00:00.000Z'],
  ['joao@compras.com', 'boleto', [[5, 2], [7, 1], [8, 1]], '2026-11-28T18:45:00.000Z'],
];

function seed() {
  memoryDb.reset();
  logger.info('Iniciando carga de dados de teste');

  TEST_USERS.forEach(({ password, ...user }) => {
    const passwordHash = bcrypt.hashSync(password, config.bcryptSaltRounds);
    userRepository.create({ ...user, passwordHash });
  });

  TEST_PRODUCTS.forEach((product) => productRepository.create(product));

  TEST_PURCHASES.forEach(([email, paymentMethod, items, createdAt]) => {
    const user = userRepository.findByEmail(email);
    const purchaseItems = items.map(([productId, quantity]) =>
      Purchase.buildItem(productRepository.findById(productId), quantity),
    );
    purchaseRepository.create({ userId: user.id, items: purchaseItems, paymentMethod, createdAt });
  });

  logger.info('Carga de dados de teste concluída', memoryDb.stats());
}

module.exports = { seed, TEST_USERS };
