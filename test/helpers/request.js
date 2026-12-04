const supertest = require('supertest');

const BASE_URL = process.env.BASE_URL;
if (!BASE_URL) throw new Error('BASE_URL não definido no arquivo .env');

/** Cliente HTTP apontando para a API definida em BASE_URL (.env). */
const api = () => supertest(BASE_URL);

/** Adiciona o header Authorization: Bearer <token> quando houver token. */
const withToken = (req, token) => (token ? req.set('Authorization', `Bearer ${token}`) : req);

module.exports = { api, withToken, BASE_URL };
