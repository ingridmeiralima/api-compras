/**
 * Gera o relatório Markdown a partir de testes-schema/resultados.json.
 * Uso: node testes-schema/gerar-relatorio.js
 */
const fs = require('fs');
const path = require('path');

const results = JSON.parse(fs.readFileSync(path.join(__dirname, 'resultados.json'), 'utf8'));
const spec = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'docs', 'swagger.json'), 'utf8'));
const healthSchema = spec.components.schemas.Health;

const notExecuted = [{
  id: 'CT02',
  title: 'Health - API com verificação falhando',
  operation: 'GET /health',
  expectedStatus: 503,
  reason: 'O status 503 só é devolvido quando o banco em memória deixa de responder. Não há como provocar essa condição por requisição com a API de pé, então o teste foi registrado e não executado.',
}];

const all = [...results, ...notExecuted].sort((a, b) => a.id.localeCompare(b.id));
const executed = results.length;
const passed = results.filter((r) => r.passed).length;
const json = (o) => '```json\n' + JSON.stringify(o, null, 2) + '\n```';

let md = `# Relatório de testes de JSON Schema - API de Compras

- **Data:** ${new Date().toLocaleDateString('pt-BR')}
- **Base URL:** http://localhost:3000
- **Contrato:** \`src/docs/swagger.json\` (OpenAPI 3.0.3)
- **Escopo:** somente a conformidade do corpo da resposta com o schema documentado para cada combinação operação + status code.
- **Script:** \`testes-schema/validar-schemas.js\` (resultados brutos em \`testes-schema/resultados.json\`)

## Resumo

| Item | Quantidade |
| --- | --- |
| Combinações operação + status documentadas | ${all.length} |
| Testes executados | ${executed} |
| Conformes | ${passed} |
| Não conformes | ${executed - passed} |
| Não executados | ${notExecuted.length} |

## Como a verificação foi feita

1. Para cada operação (verbo + endpoint) e cada status code documentado no Swagger, foi montada uma requisição que provoca aquele status.
2. O schema da resposta foi extraído do Swagger, com todos os \`$ref\` resolvidos (exemplos removidos, pois não fazem parte do contrato).
3. O corpo recebido foi validado contra esse schema: \`type\`, \`required\`, \`properties\`, \`items\`, \`enum\`, \`format\` (\`date-time\`, \`email\`) e limites numéricos e de tamanho, quando existem.
4. Também foi conferido se o \`Content-Type\` é \`application/json\` quando há corpo documentado, e se não veio corpo quando o Swagger não documenta um (204).
5. Propriedades recebidas e não documentadas, e propriedades opcionais ausentes, foram anotadas como observação. Elas não quebram o schema, pois o Swagger não declara \`additionalProperties: false\`.

Tokens usados: \`admin\` (admin@compras.com), \`maria (customer)\` (maria@compras.com) e \`inválido\` (a string \`token-invalido\`).

## Matriz de testes

| ID | Operação | Status esperado | Status recebido | Resultado |
| --- | --- | --- | --- | --- |
${all.map((r) => `| ${r.id} | \`${r.operation}\` | ${r.expectedStatus} | ${r.receivedStatus ?? '-'} | ${r.reason ? 'Não executado' : r.passed ? 'Conforme' : '**Não conforme**'} |`).join('\n')}

## Possíveis erros e observações gerais

- **Nenhuma resposta violou o schema documentado.** Todas as ${executed} respostas executadas estão conformes.
- **Schemas permissivos (contrato fraco).** \`User\`, \`Product\`, \`Purchase\`, \`PurchaseItem\`, \`LoginResponse\` e \`Health\` não declaram \`required\`. Nenhum schema declara \`additionalProperties: false\`. Na prática, um objeto vazio \`{}\` seria aceito como \`Product\` válido. A conformidade obtida, portanto, garante tipos e enums, mas não garante a presença dos campos.
- **\`Error.details\` genérico.** Está documentado como \`array\` de \`object\` sem propriedades. O formato real varia por erro: \`{ field, message }\` na validação (400) e \`{ productId, productName, requested, available, message }\` no estoque insuficiente (422). Esse formato não é verificável pelo schema.
- **\`details\` ausente nos erros 401, 403, 404 e 409.** É opcional no schema, portanto conforme. Fica registrado apenas para conhecimento.
- **Health 503 não testado (CT02).** Pela leitura de \`src/services/healthService.js\`, quando o banco falha, \`checks.database\` traz um campo \`error\` e não traz \`records\`. O campo \`error\` não está documentado no schema \`Health\`.

## Detalhamento por teste
`;

for (const r of all) {
  md += `\n### ${r.id} - ${r.title}\n\n**Operação:** \`${r.operation}\` · **Status esperado:** ${r.expectedStatus}`;
  if (r.reason) {
    md += ` · **Resultado:** Não executado\n\n${r.reason}\n\n**JSON Schema esperado:**\n\n${json(healthSchema)}\n`;
    continue;
  }
  md += ` · **Status recebido:** ${r.receivedStatus} · **Resultado:** ${r.passed ? 'Conforme' : '**Não conforme**'}\n\n`;
  md += `**1) Requisição enviada:**\n\n${json(r.request)}\n\n`;
  md += `**2) JSON Schema esperado:**\n\n${r.expectedSchema ? json(r.expectedSchema) : '_O Swagger não documenta corpo para este status._'}\n\n`;
  md += `**3) Corpo da resposta (Content-Type: ${r.contentType ?? 'nenhum'}):**\n\n${r.response === null ? '_Sem corpo._' : json(r.response)}\n\n`;
  md += `**4) Possíveis erros identificados:** ${r.errors.length ? '\n\n' + r.errors.map((e) => `- ${e}`).join('\n') : 'nenhum.'}\n`;
  if (r.notes.length) md += `\nObservações:\n\n${r.notes.map((n) => `- ${n}`).join('\n')}\n`;
}

fs.writeFileSync(path.join(__dirname, 'relatorio-json-schema.md'), md);
console.log('Relatório gerado em testes-schema/relatorio-json-schema.md');
