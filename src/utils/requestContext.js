const { AsyncLocalStorage } = require('async_hooks');

/**
 * Guarda dados da requisição atual (ex.: requestId, userId) para que
 * qualquer camada consiga registrá-los nos logs sem recebê-los por parâmetro.
 */
const storage = new AsyncLocalStorage();

function run(context, callback) {
  return storage.run(context, callback);
}

function get() {
  return storage.getStore() || {};
}

function set(key, value) {
  const store = storage.getStore();
  if (store) store[key] = value;
}

module.exports = { run, get, set };
