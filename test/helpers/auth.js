const { api } = require('./request');

/** Faz login e devolve o token JWT. */
async function login(email, password) {
  const res = await api().post('/users/login').send({ email, password });
  if (res.status !== 200) throw new Error(`Falha no login de ${email}: ${res.status} ${res.text}`);
  return res.body.token;
}

const loginAdmin = () => login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
const loginCustomer = () => login(process.env.CUSTOMER_EMAIL, process.env.CUSTOMER_PASSWORD);

module.exports = { login, loginAdmin, loginCustomer };
