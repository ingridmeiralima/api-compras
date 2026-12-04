const { api, withToken } = require('./request');

/** Nome único para evitar colisão entre execuções. */
const uniqueName = (base) => `${base} ${Date.now()}-${Math.floor(Math.random() * 1000)}`;

/** Cria um produto próprio do teste (admin) e devolve o corpo da resposta. Não toca nos produtos semeados. */
async function createProduct(adminToken, data) {
  const res = await withToken(api().post('/products'), adminToken).send({ ...data, name: uniqueName(data.name) });
  if (res.status !== 201) throw new Error(`Falha ao criar produto de apoio: ${res.status} ${res.text}`);
  return res.body;
}

/** Remove um produto criado pelo teste (ignora se já tiver sido removido). */
async function deleteProduct(adminToken, id) {
  await withToken(api().delete(`/products/${id}`), adminToken);
}

module.exports = { uniqueName, createProduct, deleteProduct };
