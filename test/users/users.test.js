const { expect } = require('chai');
const { api, withToken } = require('../helpers/request');
const { loginCustomer } = require('../helpers/auth');
const { expectSchema } = require('../helpers/schema');
const users = require('../fixtures/users.json');

const CUSTOMER_EMAIL = process.env.CUSTOMER_EMAIL;
const CUSTOMER_PASSWORD = process.env.CUSTOMER_PASSWORD;

describe('Usuários', () => {
  describe('POST /users/register', () => {
    it('CT03 - deve cadastrar usuário customer e retornar 201', async () => {
      const { name, emailPrefix, emailDomain, password } = users.registerValid;
      const email = `${emailPrefix}.${Date.now()}@${emailDomain}`;

      const res = await api().post('/users/register').send({ name, email, password });

      expect(res.status).to.equal(201);
      expectSchema(res.body, 'User');
      expect(res.body).to.include({ name, email, role: 'customer' });
      expect(res.body).to.not.have.any.keys('password', 'passwordHash');
    });

    it('CT04 - deve retornar 400 com e-mail inválido', async () => {
      const res = await api().post('/users/register').send(users.registerInvalidEmail);

      expect(res.status).to.equal(400);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('VALIDATION_ERROR');
      expect(res.body.details).to.be.an('array').that.is.not.empty;
      expect(res.body.details[0].field).to.equal('email');
    });

    it('CT05 - deve retornar 409 com e-mail já cadastrado', async () => {
      const res = await api().post('/users/register').send({ ...users.registerDuplicated, email: CUSTOMER_EMAIL });

      expect(res.status).to.equal(409);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('CONFLICT');
    });
  });

  describe('POST /users/login', () => {
    it('CT06 - deve autenticar e retornar 200 com token', async () => {
      const res = await api().post('/users/login').send({ email: CUSTOMER_EMAIL, password: CUSTOMER_PASSWORD });

      expect(res.status).to.equal(200);
      expectSchema(res.body, 'LoginResponse');
      expect(res.body.token).to.be.a('string').and.not.be.empty;
      expect(res.body.tokenType).to.equal('Bearer');
      expect(res.body.user.email).to.equal(CUSTOMER_EMAIL);
    });

    it('CT07 - deve retornar 400 sem senha', async () => {
      const res = await api().post('/users/login').send({ ...users.loginMissingPassword, email: CUSTOMER_EMAIL });

      expect(res.status).to.equal(400);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('VALIDATION_ERROR');
    });

    it('CT08 - deve retornar 401 com senha errada', async () => {
      const res = await api().post('/users/login').send({ ...users.loginWrongPassword, email: CUSTOMER_EMAIL });

      expect(res.status).to.equal(401);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('UNAUTHORIZED');
    });
  });

  describe('GET /users/me', () => {
    let customerToken;
    before(async () => { customerToken = await loginCustomer(); });

    it('CT09 - deve retornar 200 com o usuário autenticado', async () => {
      const res = await withToken(api().get('/users/me'), customerToken);

      expect(res.status).to.equal(200);
      expectSchema(res.body, 'User');
      expect(res.body.email).to.equal(CUSTOMER_EMAIL);
      expect(res.body.role).to.equal('customer');
    });

    it('CT10 - deve retornar 401 sem token', async () => {
      const res = await api().get('/users/me');

      expect(res.status).to.equal(401);
      expectSchema(res.body, 'Error');
      expect(res.body.error).to.equal('UNAUTHORIZED');
    });
  });
});
