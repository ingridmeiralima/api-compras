const { expect } = require('chai');
const { api, withToken } = require('../helpers/request');
const { loginAdmin, loginCustomer } = require('../helpers/auth');
const { createProduct, deleteProduct } = require('../helpers/products');
const { expectSchema } = require('../helpers/schema');
const purchases = require('../fixtures/purchases.json');
const products = require('../fixtures/products.json');
const users = require('../fixtures/users.json');

describe('Compras', () => {
  let adminToken;
  let customerToken;
  let supportProduct;

  before(async () => {
    adminToken = await loginAdmin();
    customerToken = await loginCustomer();
    // Produto próprio do teste, para não baixar estoque dos produtos semeados
    supportProduct = await createProduct(adminToken, products.supportProduct);
  });

  after(async () => {
    await deleteProduct(adminToken, supportProduct.id);
  });

  describe('GET /purchases', () => {
    it('CT29 - deve listar as compras do customer e retornar 200', async () => {
      const res = await withToken(api().get('/purchases'), customerToken);

      expect(res.status).to.equal(200);
      expectSchema(res.body, 'Purchase', { array: true });
      const me = await withToken(api().get('/users/me'), customerToken);
      res.body.forEach((p) => expect(p.userId).to.equal(me.body.id));
    });

    it('CT30 - deve retornar 401 com token inválido', async () => {
      const res = await withToken(api().get('/purchases'), users.invalidToken);

      expect(res.status).to.equal(401);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('UNAUTHORIZED');
    });
  });

  describe('POST /purchases', () => {
    it('CT31 - deve realizar compra e retornar 201', async () => {
      const quantity = purchases.validQuantity;
      const body = { items: [{ productId: supportProduct.id, quantity }], paymentMethod: purchases.validPaymentMethod };

      const res = await withToken(api().post('/purchases'), customerToken).send(body);

      expect(res.status).to.equal(201);
      expectSchema(res.body, 'Purchase');
      expect(res.body.status).to.equal('paid');
      expect(res.body.paymentMethod).to.equal(purchases.validPaymentMethod);
      expect(res.body.totalItems).to.equal(quantity);
      expect(res.body.items[0]).to.include({ productId: supportProduct.id, quantity, unitPrice: supportProduct.price });
      expect(res.body.total).to.be.closeTo(supportProduct.price * quantity, 0.001);

      const stock = await api().get(`/products/${supportProduct.id}`);
      expect(stock.body.stock).to.equal(supportProduct.stock - quantity);
    });

    it('CT32 - deve retornar 400 com forma de pagamento inválida', async () => {
      const res = await withToken(api().post('/purchases'), customerToken).send(purchases.invalidPaymentMethod);

      expect(res.status).to.equal(400);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('VALIDATION_ERROR');
      expect(res.body.details.map((d) => d.field)).to.include('paymentMethod');
    });

    it('CT33 - deve retornar 401 sem token', async () => {
      const res = await api().post('/purchases').send(purchases.withoutToken);

      expect(res.status).to.equal(401);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('UNAUTHORIZED');
    });

    it('CT34 - deve retornar 404 com produto inexistente', async () => {
      const res = await withToken(api().post('/purchases'), customerToken).send(purchases.nonExistentProduct);

      expect(res.status).to.equal(404);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('NOT_FOUND');
    });

    it('CT35 - deve retornar 422 com produto sem estoque', async () => {
      const res = await withToken(api().post('/purchases'), customerToken).send(purchases.outOfStock);

      expect(res.status).to.equal(422);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('UNPROCESSABLE_ENTITY');
      expect(res.body.details[0]).to.include({ productId: purchases.outOfStock.items[0].productId, available: 0 });
    });
  });

  describe('GET /purchases/{id}', () => {
    it('CT36 - deve detalhar compra própria e retornar 200', async () => {
      const res = await withToken(api().get(`/purchases/${purchases.ownPurchaseId}`), customerToken);

      expect(res.status).to.equal(200);
      expectSchema(res.body, 'Purchase');
      expect(res.body.id).to.equal(purchases.ownPurchaseId);
    });

    it('CT37 - deve retornar 400 com id não numérico', async () => {
      const res = await withToken(api().get(`/purchases/${purchases.nonNumericId}`), customerToken);

      expect(res.status).to.equal(400);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('VALIDATION_ERROR');
    });

    it('CT38 - deve retornar 401 sem token', async () => {
      const res = await api().get(`/purchases/${purchases.ownPurchaseId}`);

      expect(res.status).to.equal(401);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('UNAUTHORIZED');
    });

    it('CT39 - deve retornar 404 com compra inexistente', async () => {
      const res = await withToken(api().get(`/purchases/${purchases.nonExistentId}`), customerToken);

      expect(res.status).to.equal(404);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('NOT_FOUND');
    });
  });
});
