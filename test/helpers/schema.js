/**
 * Valida o corpo das respostas contra o JSON Schema documentado no Swagger (src/docs/swagger.json).
 * Uso: expectSchema(res.body, 'Product') ou expectSchema(res.body, 'Product', { array: true })
 */
const path = require('path');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');
const { expect } = require('chai');

const swagger = require(path.resolve(__dirname, '..', '..', 'src', 'docs', 'swagger.json'));

/** Converte um schema OpenAPI 3.0 para JSON Schema que o Ajv entende. */
function toJsonSchema(node) {
  if (Array.isArray(node)) return node.map(toJsonSchema);
  if (!node || typeof node !== 'object') return node;
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === 'example' || k === 'nullable') continue;
    if (k === '$ref') { out.$ref = v.replace('#/components/schemas/', '#/definitions/'); continue; }
    out[k] = toJsonSchema(v);
  }
  // OpenAPI 3.0: exclusiveMinimum booleano -> número
  if (node.exclusiveMinimum === true && typeof node.minimum === 'number') {
    out.exclusiveMinimum = node.minimum;
    delete out.minimum;
  }
  if (node.nullable && out.type) out.type = [].concat(out.type, 'null');
  return out;
}

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
ajv.addSchema({ $id: 'swagger', definitions: toJsonSchema(swagger.components.schemas) });

function expectSchema(body, name, { array = false } = {}) {
  const ref = { $ref: `swagger#/definitions/${name}` };
  const validate = ajv.compile(array ? { type: 'array', items: ref } : ref);
  const ok = validate(body);
  expect(ok, `Resposta fora do schema ${name}: ${ajv.errorsText(validate.errors)}`).to.equal(true);
}

module.exports = { expectSchema };
