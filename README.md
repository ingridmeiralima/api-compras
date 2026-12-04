# API de Compras

API REST em JavaScript (Node.js + Express) para controlar compras. Uma compra é uma lista de produtos com suas quantidades que o usuário paga para levar para casa.

A API tem:

- cadastro e login de usuários com autenticação por **token JWT**;
- catálogo de **produtos** (consulta pública; cadastro, alteração e remoção só para administradores);
- **realização de compras**, com validação de estoque e baixa automática;
- **banco de dados em memória** (nada para instalar);
- documentação **Swagger** navegável;
- endpoint **/health**;
- **logs por camada** em arquivo, com `requestId` para seguir uma requisição de ponta a ponta.

## Arquitetura

O código está organizado em camadas, cada uma em sua pasta dentro de `src/`:

| Camada | Pasta | Responsabilidade |
| --- | --- | --- |
| Server | `src/server` | Cria a aplicação Express, pluga os controllers e sobe o servidor HTTP |
| Controllers | `src/controllers` | **Registram as rotas e os verbos HTTP** e traduzem requisição/resposta |
| Middlewares | `src/middlewares` | Autenticação JWT, autorização por perfil, validação de `:id`, log de requisições e tratamento de erros |
| Services | `src/services` | Regras de negócio (cadastro, login, compra, estoque, saúde) |
| Models | `src/models` | Entidades (`User`, `Product`, `Purchase`) e suas validações |
| Repositories | `src/repositories` | Acesso ao banco em memória |

Pastas de apoio: `src/database` (banco em memória e dados de teste), `src/docs` (Swagger), `src/config` (configurações) e `src/utils` (logger, erros, contexto da requisição).

Fluxo de uma requisição: `Server → Middlewares → Controller → Service → Model / Repository → banco em memória`.

```
src/
├── config/index.js
├── controllers/          # rotas + verbos ficam aqui
│   ├── docsController.js
│   ├── healthController.js
│   ├── productController.js
│   ├── purchaseController.js
│   └── userController.js
├── database/
│   ├── memoryDb.js
│   └── seed.js
├── docs/swagger.json
├── middlewares/
│   ├── auth.js
│   ├── errorHandler.js
│   ├── requestLogger.js
│   └── validateId.js
├── models/
│   ├── Product.js
│   ├── Purchase.js
│   └── User.js
├── repositories/
│   ├── productRepository.js
│   ├── purchaseRepository.js
│   └── userRepository.js
├── server/
│   ├── app.js
│   └── index.js          # ponto de entrada
├── services/
│   ├── authService.js
│   ├── healthService.js
│   ├── productService.js
│   └── purchaseService.js
└── utils/
    ├── AppError.js
    ├── logger.js
    └── requestContext.js
```

## Como instalar e executar

Pré-requisito: **Node.js 18 ou superior**.

```powershell
npm install
```

```powershell
npm start
```

Para desenvolvimento, com reinício automático ao salvar arquivos:

```powershell
npm run dev
```

A API sobe em `http://localhost:3000`.

### Variáveis de ambiente (opcionais)

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `PORT` | `3000` | Porta HTTP |
| `JWT_SECRET` | `compras-api-segredo-de-desenvolvimento` | Segredo usado para assinar os tokens |
| `JWT_EXPIRES_IN` | `1h` | Validade do token (formato do `jsonwebtoken`: `30m`, `1h`, `7d`…) |
| `LOG_LEVEL` | `debug` | Nível mínimo de log: `debug`, `info`, `warn`, `error` |
| `LOG_DIR` | `./logs` | Pasta dos arquivos de log |
| `LOG_TO_FILE` | `true` | `false` para logar só no console |

Exemplo no PowerShell:

```powershell
$env:PORT = "4000"; $env:LOG_LEVEL = "info"; npm start
```

## URLs importantes

| URL | Descrição |
| --- | --- |
| http://localhost:3000/api-docs | Swagger UI (documentação interativa) |
| http://localhost:3000/api-docs.json | Especificação OpenAPI em JSON (para importar no Postman/Insomnia) |
| http://localhost:3000/health | Saúde da API |
| http://localhost:3000/ | Redireciona para o Swagger |

## Autenticação

1. Faça login em `POST /users/login`.
2. Copie o `token` da resposta.
3. Envie nas rotas protegidas o header `Authorization: Bearer <token>`.

No Swagger, clique em **Authorize** e cole apenas o token.

Perfis:

- `customer`: cliente. Faz compras e vê apenas as próprias compras.
- `admin`: administrador. Gerencia produtos e vê todas as compras.

O cadastro público (`POST /users/register`) sempre cria usuários `customer`.

## Endpoints

| Método | Rota | Autenticação | Descrição |
| --- | --- | --- | --- |
| GET | `/health` | — | Saúde da API (200 saudável, 503 com falha) |
| POST | `/users/register` | — | Cadastra usuário |
| POST | `/users/login` | — | Login; devolve o token JWT |
| GET | `/users/me` | Token | Dados do usuário autenticado |
| GET | `/products` | — | Lista produtos. Filtros opcionais: `?category=bebidas&name=leite` |
| GET | `/products/:id` | — | Detalha um produto |
| POST | `/products` | Token admin | Cadastra produto |
| PUT | `/products/:id` | Token admin | Atualiza produto (aceita atualização parcial) |
| DELETE | `/products/:id` | Token admin | Remove produto |
| POST | `/purchases` | Token | Realiza uma compra |
| GET | `/purchases` | Token | Lista compras (cliente: as próprias; admin: todas) |
| GET | `/purchases/:id` | Token | Detalha uma compra (cliente só vê as próprias) |
| GET | `/api-docs` | — | Swagger UI |

### Exemplos

Cadastro:

```http
POST /users/register
Content-Type: application/json

{ "name": "Ana Costa", "email": "ana@compras.com", "password": "Ana@123" }
```

Login:

```http
POST /users/login
Content-Type: application/json

{ "email": "maria@compras.com", "password": "Maria@123" }
```

Resposta:

```json
{
  "token": "eyJhbGciOi...",
  "tokenType": "Bearer",
  "expiresIn": "1h",
  "user": { "id": 2, "name": "Maria Silva", "email": "maria@compras.com", "role": "customer", "createdAt": "..." }
}
```

Realizar compra:

```http
POST /purchases
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 4, "quantity": 3 }
  ],
  "paymentMethod": "pix"
}
```

Resposta `201`:

```json
{
  "id": 4,
  "userId": 2,
  "items": [
    { "productId": 1, "productName": "Arroz Integral 1kg", "unitPrice": 8.9, "quantity": 2, "subtotal": 17.8 },
    { "productId": 4, "productName": "Leite Integral 1L", "unitPrice": 5.49, "quantity": 3, "subtotal": 16.47 }
  ],
  "paymentMethod": "pix",
  "status": "paid",
  "totalItems": 5,
  "total": 34.27,
  "createdAt": "..."
}
```

### Regras da compra

- `items` precisa ter de 1 a 50 itens.
- Cada item tem `productId` (inteiro positivo) e `quantity` (inteiro ≥ 1).
- O mesmo produto não pode aparecer duas vezes; some as quantidades em um único item.
- `paymentMethod` deve ser `pix`, `credit_card`, `debit_card` ou `boleto`.
- Todos os itens são conferidos **antes** de baixar o estoque. Se algum produto não existir (404) ou não tiver estoque suficiente (422), a compra é recusada e nada é alterado.
- A compra guarda o nome e o preço do produto no momento da compra. Alterar ou remover o produto depois não muda compras já feitas.

### Formato de erro

Todos os erros seguem o mesmo formato:

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Dados da compra inválidos",
  "details": [{ "field": "paymentMethod", "message": "Forma de pagamento deve ser uma de: pix, credit_card, debit_card, boleto" }],
  "requestId": "7c1f2b5e-0e4a-4c1e-9a43-2b1d1b6f9d10"
}
```

| Status | `error` | Quando |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Dados inválidos ou `:id` não numérico |
| 400 | `INVALID_JSON` | Corpo da requisição não é um JSON válido |
| 401 | `UNAUTHORIZED` | Token ausente, inválido ou expirado; login com credenciais erradas |
| 403 | `FORBIDDEN` | Cliente tentando acessar rota de admin |
| 404 | `NOT_FOUND` | Rota, produto ou compra inexistente (inclui compra de outro cliente) |
| 409 | `CONFLICT` | E-mail já cadastrado |
| 422 | `UNPROCESSABLE_ENTITY` | Estoque insuficiente |
| 500 | `INTERNAL_SERVER_ERROR` | Erro inesperado (detalhes completos ficam no log) |

## Dados de teste

Carregados automaticamente a cada vez que a API sobe.

### Usuários

| Id | Nome | E-mail | Senha | Perfil |
| --- | --- | --- | --- | --- |
| 1 | Administrador | admin@compras.com | Admin@123 | admin |
| 2 | Maria Silva | maria@compras.com | Maria@123 | customer |
| 3 | João Souza | joao@compras.com | Joao@123 | customer |

### Produtos

| Id | Nome | Categoria | Preço | Estoque |
| --- | --- | --- | --- | --- |
| 1 | Arroz Integral 1kg | alimentos | 8,90 | 100 |
| 2 | Feijão Carioca 1kg | alimentos | 7,50 | 80 |
| 3 | Café Torrado 500g | alimentos | 18,90 | 50 |
| 4 | Leite Integral 1L | bebidas | 5,49 | 120 |
| 5 | Suco de Laranja 1L | bebidas | 9,99 | 40 |
| 6 | Detergente 500ml | limpeza | 2,79 | 200 |
| 7 | Sabão em Pó 1kg | limpeza | 15,90 | 30 |
| 8 | Papel Higiênico 12un | higiene | 21,90 | 3 (estoque baixo) |
| 9 | Creme Dental 90g | higiene | 4,99 | 0 (sem estoque) |

Os produtos 8 e 9 servem para testar estoque insuficiente.

### Compras

| Id | Cliente | Itens | Pagamento | Total |
| --- | --- | --- | --- | --- |
| 1 | Maria (id 2) | 2× Arroz, 1× Feijão, 6× Leite | pix | 58,24 |
| 2 | Maria (id 2) | 1× Café, 3× Detergente | credit_card | 27,27 |
| 3 | João (id 3) | 2× Suco, 1× Sabão em Pó, 1× Papel Higiênico | boleto | 57,78 |

As compras de teste são históricas: elas não baixaram o estoque mostrado acima.

## Logs

Cada evento interno é registrado por camada:

- **console**, em formato legível;
- `logs/app.log`, com todas as camadas;
- `logs/<camada>.log`: `server.log`, `controllers.log`, `middlewares.log`, `services.log`, `models.log`, `repositories.log` e `database.log`.

Os arquivos têm um JSON por linha:

```json
{"timestamp":"2026-12-02T01:23:28.304Z","level":"INFO","layer":"Services","component":"PurchaseService","requestId":"1fb7a48b-...","userId":2,"message":"Compra realizada com sucesso","meta":{"purchaseId":4,"total":34.27}}
```

Como investigar um erro:

1. Pegue o `requestId` da resposta de erro (também vem no header `X-Request-Id`).
2. Procure por ele em `logs/app.log` para ver o caminho completo da requisição por todas as camadas:

```powershell
Select-String -Path logs\app.log -Pattern "<requestId>"
```

Também é possível enviar o seu próprio `X-Request-Id` na requisição; a API reaproveita o valor.

Senhas, hashes de senha e tokens nunca são gravados: esses campos aparecem como `[OCULTO]`.

## Notas finais

- **Os dados vivem só na memória.** Ao reiniciar a API, tudo o que foi criado é perdido e os dados de teste voltam ao estado inicial.
- O segredo JWT padrão serve apenas para estudo. Em qualquer ambiente real, defina `JWT_SECRET`.
- A pasta `logs/` cresce a cada execução e pode ser apagada a qualquer momento.
- O projeto não tem testes automatizados; a ideia é criá-los depois. O Swagger, os dados de teste e os códigos de erro acima servem de base para isso.
- Tecnologias: Node.js, Express 5, jsonwebtoken, bcryptjs e swagger-ui-express.
