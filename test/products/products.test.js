const { expect } = require('chai');
const { api, withToken } = require('../helpers/request');
const { loginAdmin, loginCustomer } = require('../helpers/auth');
const { createProduct, deleteProduct, uniqueName } = require('../helpers/products');
const { expectSchema } = require('../helpers/schema');
const products = require('../fixtures/products.json');

describe('Produtos', () => {
  let adminToken;
  let customerToken;
  const createdIds = [];

  before(async () => {
    adminToken = await loginAdmin();
    customerToken = await loginCustomer();
  });

  // Remove os produtos criados pelos testes (os semeados nunca são alterados)
  after(async () => {
    for (const id of createdIds) await deleteProduct(adminToken, id);
  });

  describe('GET /products', () => {
    it('CT11 - deve listar produtos e retornar 200', async () => {
      const res = await api().get('/products');

      expect(res.status).to.equal(200);
      expectSchema(res.body, 'Product', { array: true });
      expect(res.body).to.be.an('array').that.is.not.empty;
    });
  });

  describe('POST /products', () => {
    it('CT12 - deve cadastrar produto como admin e retornar 201', async () => {
      const body = { ...products.newProduct, name: uniqueName(products.newProduct.name) };
      const res = await withToken(api().post('/products'), adminToken).send(body);

      expect(res.status).to.equal(201);
      expectSchema(res.body, 'Product');
      expect(res.body).to.include(body);
      createdIds.push(res.body.id);
    });

    it('CT13 - deve retornar 400 sem preço', async () => {
      const res = await withToken(api().post('/products'), adminToken).send(products.invalidProduct);

      expect(res.status).to.equal(400);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('VALIDATION_ERROR');
      expect(res.body.details.map((d) => d.field)).to.include('price');
    });

    it('CT14 - deve retornar 401 sem token', async () => {
      const res = await api().post('/products').send(products.unauthorizedProduct);

      expect(res.status).to.equal(401);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('UNAUTHORIZED');
    });

    it('CT15 - deve retornar 403 para customer', async () => {
      const res = await withToken(api().post('/products'), customerToken).send(products.unauthorizedProduct);

      expect(res.status).to.equal(403);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('FORBIDDEN');
    });
  });

  describe('GET /products/{id}', () => {
    it('CT16 - deve detalhar produto existente e retornar 200', async () => {
      const res = await api().get(`/products/${products.seededProductId}`);

      expect(res.status).to.equal(200);
      expectSchema(res.body, 'Product');
      expect(res.body.id).to.equal(products.seededProductId);
    });

    it('CT17 - deve retornar 400 com id não numérico', async () => {
      const res = await api().get(`/products/${products.nonNumericId}`);

      expect(res.status).to.equal(400);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('VALIDATION_ERROR');
    });

    it('CT18 - deve retornar 404 com produto inexistente', async () => {
      const res = await api().get(`/products/${products.nonExistentId}`);

      expect(res.status).to.equal(404);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('NOT_FOUND');
    });
  });

  describe('PUT e DELETE /products/{id}', () => {
    let supportId;

    before(async () => {
      supportId = (await createProduct(adminToken, products.supportProduct)).id;
      createdIds.push(supportId);
    });

    it('CT19 - deve atualizar produto como admin e retornar 200', async () => {
      const res = await withToken(api().put(`/products/${supportId}`), adminToken).send(products.validUpdate);

      expect(res.status).to.equal(200);
      expectSchema(res.body, 'Product');
      expect(res.body).to.include({ id: supportId, ...products.validUpdate });
    });

    it('CT20 - deve retornar 400 com preço negativo', async () => {
      const res = await withToken(api().put(`/products/${supportId}`), adminToken).send(products.invalidUpdate);

      expect(res.status).to.equal(400);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('VALIDATION_ERROR');
    });

    it('CT21 - deve retornar 401 ao atualizar sem token', async () => {
      const res = await api().put(`/products/${supportId}`).send(products.simpleUpdate);

      expect(res.status).to.equal(401);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('UNAUTHORIZED');
    });

    it('CT22 - deve retornar 403 ao atualizar como customer', async () => {
      const res = await withToken(api().put(`/products/${supportId}`), customerToken).send(products.simpleUpdate);

      expect(res.status).to.equal(403);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('FORBIDDEN');
    });

    it('CT23 - deve retornar 404 ao atualizar produto inexistente', async () => {
      const res = await withToken(api().put(`/products/${products.nonExistentId}`), adminToken).send(products.simpleUpdate);

      expect(res.status).to.equal(404);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('NOT_FOUND');
    });

    it('CT25 - deve retornar 400 ao remover com id não numérico', async () => {
      const res = await withToken(api().delete(`/products/${products.nonNumericId}`), adminToken);

      expect(res.status).to.equal(400);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('VALIDATION_ERROR');
    });

    it('CT26 - deve retornar 401 ao remover sem token', async () => {
      const res = await api().delete(`/products/${supportId}`);

      expect(res.status).to.equal(401);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('UNAUTHORIZED');
    });

    it('CT27 - deve retornar 403 ao remover como customer', async () => {
      const res = await withToken(api().delete(`/products/${supportId}`), customerToken);

      expect(res.status).to.equal(403);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('FORBIDDEN');
    });

    it('CT28 - deve retornar 404 ao remover produto inexistente', async () => {
      const res = await withToken(api().delete(`/products/${products.nonExistentId}`), adminToken);

      expect(res.status).to.equal(404);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('NOT_FOUND');
    });

    // Sucesso do DELETE por último, sobre o produto de apoio
    it('CT24 - deve remover produto como admin e retornar 204 sem corpo', async () => {
      const res = await withToken(api().delete(`/products/${supportId}`), adminToken);

      expect(res.status).to.equal(204);
      expect(res.text).to.be.oneOf(['', undefined]);

      const check = await api().get(`/products/${supportId}`);
      expect(check.status).to.equal(404);
    });
  });
});
