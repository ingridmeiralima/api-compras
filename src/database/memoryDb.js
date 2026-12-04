/**
 * Banco de dados em memória.
 * Os dados vivem apenas enquanto o processo está rodando: ao reiniciar a API,
 * tudo volta ao estado inicial definido em seed.js.
 */
const db = {
  users: [],
  products: [],
  purchases: [],
};

const sequences = {
  users: 0,
  products: 0,
  purchases: 0,
};

function nextId(table) {
  sequences[table] += 1;
  return sequences[table];
}

function reset() {
  Object.keys(db).forEach((table) => {
    db[table] = [];
    sequences[table] = 0;
  });
}

/** Usado pelo /health para conferir se o banco responde. */
function stats() {
  return {
    users: db.users.length,
    products: db.products.length,
    purchases: db.purchases.length,
  };
}

module.exports = { db, nextId, reset, stats };
