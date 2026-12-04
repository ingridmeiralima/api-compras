const { expect } = require('chai');
const { api } = require('../helpers/request');
const { expectSchema } = require('../helpers/schema');

describe('Health — GET /health', () => {
  it('CT01 - deve retornar 200 com a API saudável', async () => {
    const res = await api().get('/health');

    expect(res.status).to.equal(200);
    expectSchema(res.body, 'Health');
    expect(res.body.status).to.equal('healthy');
    expect(res.body.checks.database.status).to.equal('up');
    expect(res.body.checks.memory.status).to.equal('up');
  });

  // Exige derrubar o banco em memória ou estourar a memória do processo; não é possível provocar por requisição.
  it.skip('CT02 - deve retornar 503 quando alguma verificação falhar');
});
