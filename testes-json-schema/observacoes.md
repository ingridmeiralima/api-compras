### Não conformidades

- Nenhuma. Os 38 casos executados receberam o status documentado e todos os corpos estão de acordo com o schema do Swagger: tipos, `enum` (`status`, `role`, `paymentMethod`, `checks.*.status`), formato `date-time` e campos obrigatórios do `Error` (`error`, `message`).
- O `DELETE /products/{id}` → 204 (CT24) voltou sem corpo, como o Swagger documenta.
- Nenhuma propriedade não documentada apareceu nos corpos recebidos (verificação recursiva contra `properties` de cada schema).

### Status diferentes do documentado

- Nenhum.

### Fragilidades do contrato (observações: não quebram o schema, mas deixam a validação permissiva)

- **Schemas de resposta de sucesso sem `required`:** `Health`, `User`, `LoginResponse`, `Product`, `PurchaseItem` e `Purchase` não declaram campos obrigatórios. Uma resposta `{}` passaria na validação de qualquer 200/201. Sugestão: marcar ao menos `id`, `name`, `price`, `stock` (Product); `token`, `user` (LoginResponse); `id`, `email`, `role` (User); `id`, `userId`, `items`, `paymentMethod`, `status`, `total` (Purchase); `status`, `checks` (Health).
- **Nenhum schema usa `additionalProperties: false`.** Campos extras (por exemplo `password`/`passwordHash` vazando em `User`) não seriam detectados pela validação. Nesta execução não apareceu nenhum.
- **`Error.details` é genérico** (`array` de `object` sem propriedades). Foram observados três formatos reais não descritos:
  - 400 (CT04, CT07, CT13, CT17, CT20, CT25, CT32, CT37): `{ field, message }`;
  - 404 em `POST /purchases` (CT34): `{ productId, message }`;
  - 422 em `POST /purchases` (CT35): `{ productId, productName, requested, available, message }`.
- **`Error.error` não tem `enum`.** O README lista os códigos estáveis (`VALIDATION_ERROR`, `INVALID_JSON`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `UNPROCESSABLE_ENTITY`, `INTERNAL_SERVER_ERROR`), mas o schema aceita qualquer string.
- **`Error.requestId` é opcional no schema**, embora tenha vindo em todas as respostas de erro; poderia ser `required` e ter `format: uuid`.
- **`details` ausente** nos erros 401, 403, 409 e nos 404 de recurso por id (CT05, CT08, CT10, CT14, CT15, CT18, CT21–CT23, CT26–CT28, CT30, CT33, CT38, CT39). É permitido (campo opcional), mas vale documentar em quais status ele vem.
- **Sem limites numéricos nas respostas:** `id`, `userId`, `stock`, `quantity`, `totalItems` sem `minimum`; `price`, `unitPrice`, `subtotal`, `total` sem `minimum`/`exclusiveMinimum`; `Purchase.items` sem `minItems: 1`.
- **`ProductRequest`/`ProductUpdateRequest` usam `exclusiveMinimum: true`** (sintaxe booleana do OpenAPI 3.0). Correto em 3.0.3, mas quebra se o documento migrar para OpenAPI 3.1.
- **Status não documentados no Swagger:** o README cita `400 INVALID_JSON` (JSON malformado), `500 INTERNAL_SERVER_ERROR` e 404 de rota inexistente, que não aparecem nas operações.
- **Mensagem de validação imprecisa (observação fora do schema):** no `PUT /products/{id}` com `price: -5` (CT20), a mensagem é "Preço é obrigatório e deve ser um número maior que zero", embora o PUT aceite atualização parcial e o campo tenha sido enviado.

### Combinações não executadas

- **CT02 — `GET /health` → 503:** depende de o banco em memória ou a memória do processo falharem; não é possível provocar por requisição sem alterar a API.

### Dados alterados pela execução

- Criado 1 usuário `customer` (`teste.schema.<timestamp>@compras.com`).
- Criados 2 produtos (categoria `testes`): um permanece (CT12) e o de apoio (id 14) foi atualizado (CT19), comprado (CT31) e removido (CT24).
- Criada 1 compra da Maria (CT31) sobre o produto de apoio. Produtos e compras semeados não foram alterados.
