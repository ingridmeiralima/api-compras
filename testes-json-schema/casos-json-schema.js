/**
 * Testes de conformidade de JSON Schema — API de Compras
 * Uma verificação por combinação operação (verbo + endpoint) + status documentado no Swagger.
 *
 * Executar (com a API de pé em http://localhost:3000):
 *   node testes-json-schema/casos-json-schema.js
 *
 * Dados usados: usuários de teste do README.md (admin, maria) e recursos criados pelo próprio script.
 * Os produtos semeados não são alterados nem removidos: PUT/DELETE/compra com sucesso usam um produto criado aqui.
 */
const path = require('path');
const os = require('os');
const { createRunner } = require(path.join(os.homedir(), '.claude', 'skills', 'testar-json-schema-de-apis', 'scripts', 'schema-validator.js'));

const BASE_URL = process.env.API_URL || 'http://localhost:3000';
const runner = createRunner({
  specPath: 'src/docs/swagger.json',
  baseUrl: BASE_URL,
  meta: { funcionalidade: 'API de Compras', dadosBanco: 'Usuários, Produtos e Compras', arquivoDadosTeste: 'README.md' },
});

// Credenciais de teste documentadas no README.md
const ADMIN = { email: 'admin@compras.com', password: 'Admin@123' };
const MARIA = { email: 'maria@compras.com', password: 'Maria@123' };
const INEXISTENTE = 999999;
const TOKEN_INVALIDO = 'token-invalido';

async function login(cred) {
  const r = await runner.call('POST', '/users/login', { body: cred });
  if (r.status !== 200) throw new Error(`Falha no login de ${cred.email}: ${r.status} ${r.text}`);
  return r.json.token;
}

async function criarProduto(adminToken, sufixo) {
  const r = await runner.call('POST', '/products', {
    token: adminToken,
    body: { name: `Produto Teste Schema ${sufixo} ${Date.now()}`, description: 'Criado pelos testes de JSON Schema', category: 'testes', price: 10.5, stock: 10 },
  });
  if (r.status !== 201) throw new Error(`Falha ao criar produto de apoio: ${r.status} ${r.text}`);
  return r.json.id;
}

(async () => {
  const admin = await login(ADMIN);
  const maria = await login(MARIA);
  const uniq = Date.now();

  // ---------- Health ----------
  await runner.test({ id: 'CT01', title: 'Health saudável', method: 'GET', route: '/health', url: '/health', status: 200 });
  runner.skip({ id: 'CT02', title: 'Health com verificação falhando', method: 'GET', route: '/health', status: 503,
    reason: 'Exige derrubar o banco em memória ou estourar a memória do processo; não é possível provocar por requisição.' });

  // ---------- Usuários ----------
  await runner.test({ id: 'CT03', title: 'Cadastro de usuário com sucesso', method: 'POST', route: '/users/register', url: '/users/register', status: 201,
    body: { name: 'Teste Schema', email: `teste.schema.${uniq}@compras.com`, password: 'Teste@123' } });
  await runner.test({ id: 'CT04', title: 'Cadastro com dados inválidos', method: 'POST', route: '/users/register', url: '/users/register', status: 400,
    body: { name: 'Teste Schema', email: 'email-invalido', password: 'Teste@123' } });
  await runner.test({ id: 'CT05', title: 'Cadastro com e-mail já existente', method: 'POST', route: '/users/register', url: '/users/register', status: 409,
    body: { name: 'Maria Duplicada', email: MARIA.email, password: 'Teste@123' } });

  await runner.test({ id: 'CT06', title: 'Login com sucesso', method: 'POST', route: '/users/login', url: '/users/login', status: 200, body: MARIA });
  await runner.test({ id: 'CT07', title: 'Login com dados inválidos (sem senha)', method: 'POST', route: '/users/login', url: '/users/login', status: 400,
    body: { email: MARIA.email } });
  await runner.test({ id: 'CT08', title: 'Login com senha errada', method: 'POST', route: '/users/login', url: '/users/login', status: 401,
    body: { email: MARIA.email, password: 'SenhaErrada@1' } });

  await runner.test({ id: 'CT09', title: 'Usuário autenticado', method: 'GET', route: '/users/me', url: '/users/me', status: 200, token: maria, tokenLabel: 'Maria (customer)' });
  await runner.test({ id: 'CT10', title: 'Usuário autenticado sem token', method: 'GET', route: '/users/me', url: '/users/me', status: 401 });

  // ---------- Produtos ----------
  await runner.test({ id: 'CT11', title: 'Listar produtos', method: 'GET', route: '/products', url: '/products', status: 200 });

  await runner.test({ id: 'CT12', title: 'Cadastrar produto (admin)', method: 'POST', route: '/products', url: '/products', status: 201,
    token: admin, tokenLabel: 'admin',
    body: { name: `Azeite Teste Schema ${uniq}`, description: 'Criado pelos testes de JSON Schema', category: 'testes', price: 39.9, stock: 25 } });
  await runner.test({ id: 'CT13', title: 'Cadastrar produto com dados inválidos', method: 'POST', route: '/products', url: '/products', status: 400,
    token: admin, tokenLabel: 'admin', body: { name: 'Produto sem preço', stock: 5 } });
  await runner.test({ id: 'CT14', title: 'Cadastrar produto sem token', method: 'POST', route: '/products', url: '/products', status: 401,
    body: { name: 'Produto sem token', price: 1.5, stock: 1 } });
  await runner.test({ id: 'CT15', title: 'Cadastrar produto como customer', method: 'POST', route: '/products', url: '/products', status: 403,
    token: maria, tokenLabel: 'Maria (customer)', body: { name: 'Produto customer', price: 1.5, stock: 1 } });

  await runner.test({ id: 'CT16', title: 'Detalhar produto existente', method: 'GET', route: '/products/{id}', url: '/products/1', status: 200 });
  await runner.test({ id: 'CT17', title: 'Detalhar produto com id não numérico', method: 'GET', route: '/products/{id}', url: '/products/abc', status: 400 });
  await runner.test({ id: 'CT18', title: 'Detalhar produto inexistente', method: 'GET', route: '/products/{id}', url: `/products/${INEXISTENTE}`, status: 404 });

  // Produto de apoio para PUT, compra e DELETE (não mexe nos produtos semeados)
  const apoioId = await criarProduto(admin, 'apoio');

  await runner.test({ id: 'CT19', title: 'Atualizar produto (admin)', method: 'PUT', route: '/products/{id}', url: `/products/${apoioId}`, status: 200,
    token: admin, tokenLabel: 'admin', body: { price: 11.25, stock: 20 } });
  await runner.test({ id: 'CT20', title: 'Atualizar produto com dados inválidos', method: 'PUT', route: '/products/{id}', url: `/products/${apoioId}`, status: 400,
    token: admin, tokenLabel: 'admin', body: { price: -5 } });
  await runner.test({ id: 'CT21', title: 'Atualizar produto sem token', method: 'PUT', route: '/products/{id}', url: `/products/${apoioId}`, status: 401,
    body: { price: 12 } });
  await runner.test({ id: 'CT22', title: 'Atualizar produto como customer', method: 'PUT', route: '/products/{id}', url: `/products/${apoioId}`, status: 403,
    token: maria, tokenLabel: 'Maria (customer)', body: { price: 12 } });
  await runner.test({ id: 'CT23', title: 'Atualizar produto inexistente', method: 'PUT', route: '/products/{id}', url: `/products/${INEXISTENTE}`, status: 404,
    token: admin, tokenLabel: 'admin', body: { price: 12 } });

  // DELETE sem sucesso (o 204 roda por último)
  await runner.test({ id: 'CT25', title: 'Remover produto com id não numérico', method: 'DELETE', route: '/products/{id}', url: '/products/abc', status: 400,
    token: admin, tokenLabel: 'admin' });
  await runner.test({ id: 'CT26', title: 'Remover produto sem token', method: 'DELETE', route: '/products/{id}', url: `/products/${apoioId}`, status: 401 });
  await runner.test({ id: 'CT27', title: 'Remover produto como customer', method: 'DELETE', route: '/products/{id}', url: `/products/${apoioId}`, status: 403,
    token: maria, tokenLabel: 'Maria (customer)' });
  await runner.test({ id: 'CT28', title: 'Remover produto inexistente', method: 'DELETE', route: '/products/{id}', url: `/products/${INEXISTENTE}`, status: 404,
    token: admin, tokenLabel: 'admin' });

  // ---------- Compras ----------
  await runner.test({ id: 'CT29', title: 'Listar compras (customer)', method: 'GET', route: '/purchases', url: '/purchases', status: 200, token: maria, tokenLabel: 'Maria (customer)' });
  await runner.test({ id: 'CT30', title: 'Listar compras com token inválido', method: 'GET', route: '/purchases', url: '/purchases', status: 401, token: TOKEN_INVALIDO, tokenLabel: 'inválido' });

  await runner.test({ id: 'CT31', title: 'Realizar compra com sucesso', method: 'POST', route: '/purchases', url: '/purchases', status: 201,
    token: maria, tokenLabel: 'Maria (customer)', body: { items: [{ productId: apoioId, quantity: 2 }], paymentMethod: 'pix' } });
  await runner.test({ id: 'CT32', title: 'Realizar compra com forma de pagamento inválida', method: 'POST', route: '/purchases', url: '/purchases', status: 400,
    token: maria, tokenLabel: 'Maria (customer)', body: { items: [{ productId: 1, quantity: 1 }], paymentMethod: 'dinheiro' } });
  await runner.test({ id: 'CT33', title: 'Realizar compra sem token', method: 'POST', route: '/purchases', url: '/purchases', status: 401,
    body: { items: [{ productId: 1, quantity: 1 }], paymentMethod: 'pix' } });
  await runner.test({ id: 'CT34', title: 'Realizar compra com produto inexistente', method: 'POST', route: '/purchases', url: '/purchases', status: 404,
    token: maria, tokenLabel: 'Maria (customer)', body: { items: [{ productId: INEXISTENTE, quantity: 1 }], paymentMethod: 'pix' } });
  await runner.test({ id: 'CT35', title: 'Realizar compra sem estoque (produto 9)', method: 'POST', route: '/purchases', url: '/purchases', status: 422,
    token: maria, tokenLabel: 'Maria (customer)', body: { items: [{ productId: 9, quantity: 1 }], paymentMethod: 'pix' } });

  await runner.test({ id: 'CT36', title: 'Detalhar compra própria', method: 'GET', route: '/purchases/{id}', url: '/purchases/1', status: 200, token: maria, tokenLabel: 'Maria (customer)' });
  await runner.test({ id: 'CT37', title: 'Detalhar compra com id não numérico', method: 'GET', route: '/purchases/{id}', url: '/purchases/abc', status: 400, token: maria, tokenLabel: 'Maria (customer)' });
  await runner.test({ id: 'CT38', title: 'Detalhar compra sem token', method: 'GET', route: '/purchases/{id}', url: '/purchases/1', status: 401 });
  await runner.test({ id: 'CT39', title: 'Detalhar compra inexistente', method: 'GET', route: '/purchases/{id}', url: `/purchases/${INEXISTENTE}`, status: 404, token: maria, tokenLabel: 'Maria (customer)' });

  // DELETE com sucesso por último sobre o produto de apoio
  await runner.test({ id: 'CT24', title: 'Remover produto (admin)', method: 'DELETE', route: '/products/{id}', url: `/products/${apoioId}`, status: 204,
    token: admin, tokenLabel: 'admin' });

  runner.save('testes-json-schema/resultados.json');
})().catch((e) => { console.error(e); process.exit(1); });
