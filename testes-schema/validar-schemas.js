/**
 * Testes de conformidade de JSON Schema (respostas x Swagger) da API de Compras.
 * Uso: node testes-schema/validar-schemas.js
 * Gera: testes-schema/relatorio-json-schema.md e testes-schema/resultados.json
 */
const fs = require('fs');
const path = require('path');

const BASE = 'http://localhost:3000';
const spec = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'docs', 'swagger.json'), 'utf8'));

// ---------- resolução de $ref ----------
function getRef(ref) {
  return ref.replace(/^#\//, '').split('/').reduce((o, k) => o[k], spec);
}
function deref(node) {
  if (Array.isArray(node)) return node.map(deref);
  if (node && typeof node === 'object') {
    if (node.$ref) return deref(getRef(node.$ref));
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === 'example') continue; // exemplos não fazem parte do contrato
      out[k] = deref(v);
    }
    return out;
  }
  return node;
}

/** Retorna o schema esperado (já resolvido) para operação + status, ou null se não houver corpo documentado. */
function expectedSchema(method, route, status) {
  const op = spec.paths[route][method.toLowerCase()];
  let resp = op.responses[String(status)];
  if (!resp) return { documented: false };
  if (resp.$ref) resp = getRef(resp.$ref);
  const schema = resp.content?.['application/json']?.schema;
  return { documented: true, hasBody: !!schema, schema: schema ? deref(schema) : null };
}

// ---------- validador (subconjunto OpenAPI 3.0 usado no swagger) ----------
const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);

function validate(schema, data, p = '$', errors = [], notes = []) {
  if (!schema) return { errors, notes };
  const t = typeOf(data);
  if (schema.type) {
    const ok = schema.type === t || (schema.type === 'number' && t === 'integer');
    if (!ok) {
      errors.push(`${p}: tipo esperado "${schema.type}", recebido "${t}" (${JSON.stringify(data)})`);
      return { errors, notes };
    }
  }
  if (schema.enum && !schema.enum.includes(data)) errors.push(`${p}: valor ${JSON.stringify(data)} fora do enum [${schema.enum.join(', ')}]`);
  if (t === 'string') {
    if (schema.format === 'date-time' && (isNaN(Date.parse(data)) || !/^\d{4}-\d{2}-\d{2}T/.test(data))) errors.push(`${p}: "${data}" não é date-time válido`);
    if (schema.format === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data)) errors.push(`${p}: "${data}" não é e-mail válido`);
    if (schema.minLength != null && data.length < schema.minLength) errors.push(`${p}: tamanho < minLength ${schema.minLength}`);
    if (schema.maxLength != null && data.length > schema.maxLength) errors.push(`${p}: tamanho > maxLength ${schema.maxLength}`);
  }
  if (t === 'integer' || t === 'number') {
    if (schema.minimum != null) {
      if (schema.exclusiveMinimum === true ? data <= schema.minimum : data < schema.minimum) errors.push(`${p}: ${data} abaixo do mínimo ${schema.minimum}`);
    }
  }
  if (t === 'object') {
    for (const r of schema.required || []) if (!(r in data)) errors.push(`${p}: propriedade obrigatória "${r}" ausente`);
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(data)) {
      if (props[k]) validate(props[k], v, `${p}.${k}`, errors, notes);
      else if (schema.properties) {
        if (schema.additionalProperties === false) errors.push(`${p}: propriedade não permitida "${k}"`);
        else notes.push(`${p}.${k}: propriedade não documentada no schema (aceita, pois additionalProperties não é false)`);
      }
    }
    for (const k of Object.keys(props)) if (!(k in data) && !(schema.required || []).includes(k)) notes.push(`${p}.${k}: propriedade documentada (opcional) ausente na resposta`);
  }
  if (t === 'array') {
    if (schema.minItems != null && data.length < schema.minItems) errors.push(`${p}: menos itens que minItems ${schema.minItems}`);
    if (schema.maxItems != null && data.length > schema.maxItems) errors.push(`${p}: mais itens que maxItems ${schema.maxItems}`);
    if (schema.items) data.forEach((it, i) => validate(schema.items, it, `${p}[${i}]`, errors, notes));
  }
  return { errors, notes };
}

// ---------- execução ----------
async function call(method, url, { token, body, rawBody } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined || rawBody !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + url, { method, headers, body: rawBody ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const text = await res.text();
  let json;
  try { json = text ? JSON.parse(text) : undefined; } catch { json = undefined; }
  return { status: res.status, contentType: res.headers.get('content-type'), text, json };
}

async function login(email, password) {
  const r = await call('POST', '/users/login', { body: { email, password } });
  return r.json.token;
}

const results = [];
async function run(id, title, method, route, url, expectedStatus, opts = {}) {
  const exp = expectedSchema(method, route, expectedStatus);
  const r = await call(method, url, opts);
  const errors = [];
  let notes = [];
  if (r.status !== expectedStatus) errors.push(`Status esperado ${expectedStatus}, recebido ${r.status} (schema validado contra o status esperado)`);
  if (exp.hasBody) {
    if (!r.contentType || !r.contentType.includes('application/json')) errors.push(`Content-Type esperado application/json, recebido "${r.contentType}"`);
    if (r.json === undefined) errors.push('Corpo da resposta ausente ou não é JSON');
    else {
      const v = validate(exp.schema, r.json);
      errors.push(...v.errors);
      notes = v.notes;
    }
  } else if (r.text) {
    errors.push(`Swagger não documenta corpo para ${expectedStatus}, mas a resposta trouxe corpo: ${r.text}`);
  }
  // dedup notas repetidas em arrays: troca índice por []
  notes = [...new Set(notes.map((n) => n.replace(/\[\d+\]/g, '[]')))];
  const request = { method, url: BASE + url, headers: {} };
  if (opts.token) request.headers.Authorization = 'Bearer <token ' + opts.tokenLabel + '>';
  if (opts.body !== undefined || opts.rawBody !== undefined) request.headers['Content-Type'] = 'application/json';
  if (opts.body !== undefined) request.body = opts.body;
  if (opts.rawBody !== undefined) request.body = opts.rawBody;
  results.push({ id, title, operation: `${method} ${route}`, expectedStatus, receivedStatus: r.status, request, expectedSchema: exp.hasBody ? exp.schema : null, response: r.json ?? (r.text || null), contentType: r.contentType, passed: errors.length === 0, errors, notes });
  console.log(`${errors.length ? 'FALHOU' : 'PASSOU'}  ${id} ${method} ${url} -> ${r.status} (esperado ${expectedStatus})`);
  return r;
}

(async () => {
  const adminToken = await login('admin@compras.com', 'Admin@123');
  const mariaToken = await login('maria@compras.com', 'Maria@123');
  const admin = { token: adminToken, tokenLabel: 'admin' };
  const maria = { token: mariaToken, tokenLabel: 'maria (customer)' };
  const invalid = { token: 'token-invalido', tokenLabel: 'inválido' };
  invalid.token = 'token-invalido';
  const uniq = Date.now();

  // Health
  await run('CT01', 'Health - API saudável', 'GET', '/health', '/health', 200);

  // Usuários
  await run('CT03', 'Cadastro de usuário com sucesso', 'POST', '/users/register', '/users/register', 201, { body: { name: 'Ana Costa', email: `ana.${uniq}@compras.com`, password: 'Ana@123' } });
  await run('CT04', 'Cadastro com e-mail inválido', 'POST', '/users/register', '/users/register', 400, { body: { name: 'Ana Costa', email: 'email-invalido', password: 'Ana@123' } });
  await run('CT05', 'Cadastro com e-mail já existente', 'POST', '/users/register', '/users/register', 409, { body: { name: 'Maria Silva', email: 'maria@compras.com', password: 'Maria@123' } });
  await run('CT06', 'Login com sucesso', 'POST', '/users/login', '/users/login', 200, { body: { email: 'maria@compras.com', password: 'Maria@123' } });
  await run('CT07', 'Login sem senha', 'POST', '/users/login', '/users/login', 400, { body: { email: 'maria@compras.com' } });
  await run('CT08', 'Login com senha errada', 'POST', '/users/login', '/users/login', 401, { body: { email: 'maria@compras.com', password: 'Errada@123' } });
  await run('CT09', 'Usuário autenticado', 'GET', '/users/me', '/users/me', 200, maria);
  await run('CT10', 'Usuário autenticado sem token válido', 'GET', '/users/me', '/users/me', 401, invalid);

  // Produtos
  await run('CT11', 'Listar produtos', 'GET', '/products', '/products', 200);
  const created = await run('CT12', 'Cadastrar produto (admin)', 'POST', '/products', '/products', 201, { ...admin, body: { name: 'Azeite Extra Virgem 500ml', description: 'Azeite português', category: 'alimentos', price: 39.9, stock: 25 } });
  const newId = created.json?.id ?? 99998;
  await run('CT13', 'Cadastrar produto com dados inválidos', 'POST', '/products', '/products', 400, { ...admin, body: { name: 'A', price: -1, stock: -1 } });
  await run('CT14', 'Cadastrar produto sem token válido', 'POST', '/products', '/products', 401, { ...invalid, body: { name: 'Produto X', price: 10, stock: 1 } });
  await run('CT15', 'Cadastrar produto como customer', 'POST', '/products', '/products', 403, { ...maria, body: { name: 'Produto X', price: 10, stock: 1 } });
  await run('CT16', 'Detalhar produto existente', 'GET', '/products/{id}', '/products/1', 200);
  await run('CT17', 'Detalhar produto com id não numérico', 'GET', '/products/{id}', '/products/abc', 400);
  await run('CT18', 'Detalhar produto inexistente', 'GET', '/products/{id}', '/products/99999', 404);
  await run('CT19', 'Atualizar produto (admin)', 'PUT', '/products/{id}', `/products/${newId}`, 200, { ...admin, body: { price: 41.5, stock: 30 } });
  await run('CT20', 'Atualizar produto com dados inválidos', 'PUT', '/products/{id}', `/products/${newId}`, 400, { ...admin, body: { price: -5 } });
  await run('CT21', 'Atualizar produto sem token válido', 'PUT', '/products/{id}', `/products/${newId}`, 401, { ...invalid, body: { price: 41.5 } });
  await run('CT22', 'Atualizar produto como customer', 'PUT', '/products/{id}', `/products/${newId}`, 403, { ...maria, body: { price: 41.5 } });
  await run('CT23', 'Atualizar produto inexistente', 'PUT', '/products/{id}', '/products/99999', 404, { ...admin, body: { price: 41.5 } });
  await run('CT25', 'Remover produto com id não numérico', 'DELETE', '/products/{id}', '/products/abc', 400, admin);
  await run('CT26', 'Remover produto sem token válido', 'DELETE', '/products/{id}', `/products/${newId}`, 401, invalid);
  await run('CT27', 'Remover produto como customer', 'DELETE', '/products/{id}', `/products/${newId}`, 403, maria);
  await run('CT28', 'Remover produto inexistente', 'DELETE', '/products/{id}', '/products/99999', 404, admin);
  await run('CT24', 'Remover produto (admin)', 'DELETE', '/products/{id}', `/products/${newId}`, 204, admin);

  // Compras
  await run('CT29', 'Realizar compra com sucesso', 'POST', '/purchases', '/purchases', 201, { ...maria, body: { items: [{ productId: 1, quantity: 2 }, { productId: 4, quantity: 3 }], paymentMethod: 'pix' } });
  await run('CT30', 'Realizar compra com forma de pagamento inválida', 'POST', '/purchases', '/purchases', 400, { ...maria, body: { items: [{ productId: 1, quantity: 1 }], paymentMethod: 'dinheiro' } });
  await run('CT31', 'Realizar compra sem token válido', 'POST', '/purchases', '/purchases', 401, { ...invalid, body: { items: [{ productId: 1, quantity: 1 }], paymentMethod: 'pix' } });
  await run('CT32', 'Realizar compra com produto inexistente', 'POST', '/purchases', '/purchases', 404, { ...maria, body: { items: [{ productId: 99999, quantity: 1 }], paymentMethod: 'pix' } });
  await run('CT33', 'Realizar compra sem estoque', 'POST', '/purchases', '/purchases', 422, { ...maria, body: { items: [{ productId: 9, quantity: 1 }], paymentMethod: 'pix' } });
  await run('CT34', 'Listar compras', 'GET', '/purchases', '/purchases', 200, maria);
  await run('CT35', 'Listar compras sem token válido', 'GET', '/purchases', '/purchases', 401, invalid);
  await run('CT36', 'Detalhar compra própria', 'GET', '/purchases/{id}', '/purchases/1', 200, maria);
  await run('CT37', 'Detalhar compra com id não numérico', 'GET', '/purchases/{id}', '/purchases/abc', 400, maria);
  await run('CT38', 'Detalhar compra sem token válido', 'GET', '/purchases/{id}', '/purchases/1', 401, invalid);
  await run('CT39', 'Detalhar compra inexistente', 'GET', '/purchases/{id}', '/purchases/99999', 404, maria);

  results.sort((a, b) => a.id.localeCompare(b.id));
  fs.writeFileSync(path.join(__dirname, 'resultados.json'), JSON.stringify(results, null, 2));
  console.log(`\n${results.filter((r) => r.passed).length}/${results.length} passaram`);
})();
