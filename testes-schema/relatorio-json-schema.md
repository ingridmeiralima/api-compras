# Relatório de testes de JSON Schema - API de Compras

- **Data:** 02/12/2026
- **Base URL:** http://localhost:3000
- **Contrato:** `src/docs/swagger.json` (OpenAPI 3.0.3)
- **Escopo:** somente a conformidade do corpo da resposta com o schema documentado para cada combinação operação + status code.
- **Script:** `testes-schema/validar-schemas.js` (resultados brutos em `testes-schema/resultados.json`)

## Resumo

| Item | Quantidade |
| --- | --- |
| Combinações operação + status documentadas | 39 |
| Testes executados | 38 |
| Conformes | 38 |
| Não conformes | 0 |
| Não executados | 1 |

## Como a verificação foi feita

1. Para cada operação (verbo + endpoint) e cada status code documentado no Swagger, foi montada uma requisição que provoca aquele status.
2. O schema da resposta foi extraído do Swagger, com todos os `$ref` resolvidos (exemplos removidos, pois não fazem parte do contrato).
3. O corpo recebido foi validado contra esse schema: `type`, `required`, `properties`, `items`, `enum`, `format` (`date-time`, `email`) e limites numéricos e de tamanho, quando existem.
4. Também foi conferido se o `Content-Type` é `application/json` quando há corpo documentado, e se não veio corpo quando o Swagger não documenta um (204).
5. Propriedades recebidas e não documentadas, e propriedades opcionais ausentes, foram anotadas como observação. Elas não quebram o schema, pois o Swagger não declara `additionalProperties: false`.

Tokens usados: `admin` (admin@compras.com), `maria (customer)` (maria@compras.com) e `inválido` (a string `token-invalido`).

## Matriz de testes

| ID | Operação | Status esperado | Status recebido | Resultado |
| --- | --- | --- | --- | --- |
| CT01 | `GET /health` | 200 | 200 | Conforme |
| CT02 | `GET /health` | 503 | - | Não executado |
| CT03 | `POST /users/register` | 201 | 201 | Conforme |
| CT04 | `POST /users/register` | 400 | 400 | Conforme |
| CT05 | `POST /users/register` | 409 | 409 | Conforme |
| CT06 | `POST /users/login` | 200 | 200 | Conforme |
| CT07 | `POST /users/login` | 400 | 400 | Conforme |
| CT08 | `POST /users/login` | 401 | 401 | Conforme |
| CT09 | `GET /users/me` | 200 | 200 | Conforme |
| CT10 | `GET /users/me` | 401 | 401 | Conforme |
| CT11 | `GET /products` | 200 | 200 | Conforme |
| CT12 | `POST /products` | 201 | 201 | Conforme |
| CT13 | `POST /products` | 400 | 400 | Conforme |
| CT14 | `POST /products` | 401 | 401 | Conforme |
| CT15 | `POST /products` | 403 | 403 | Conforme |
| CT16 | `GET /products/{id}` | 200 | 200 | Conforme |
| CT17 | `GET /products/{id}` | 400 | 400 | Conforme |
| CT18 | `GET /products/{id}` | 404 | 404 | Conforme |
| CT19 | `PUT /products/{id}` | 200 | 200 | Conforme |
| CT20 | `PUT /products/{id}` | 400 | 400 | Conforme |
| CT21 | `PUT /products/{id}` | 401 | 401 | Conforme |
| CT22 | `PUT /products/{id}` | 403 | 403 | Conforme |
| CT23 | `PUT /products/{id}` | 404 | 404 | Conforme |
| CT24 | `DELETE /products/{id}` | 204 | 204 | Conforme |
| CT25 | `DELETE /products/{id}` | 400 | 400 | Conforme |
| CT26 | `DELETE /products/{id}` | 401 | 401 | Conforme |
| CT27 | `DELETE /products/{id}` | 403 | 403 | Conforme |
| CT28 | `DELETE /products/{id}` | 404 | 404 | Conforme |
| CT29 | `POST /purchases` | 201 | 201 | Conforme |
| CT30 | `POST /purchases` | 400 | 400 | Conforme |
| CT31 | `POST /purchases` | 401 | 401 | Conforme |
| CT32 | `POST /purchases` | 404 | 404 | Conforme |
| CT33 | `POST /purchases` | 422 | 422 | Conforme |
| CT34 | `GET /purchases` | 200 | 200 | Conforme |
| CT35 | `GET /purchases` | 401 | 401 | Conforme |
| CT36 | `GET /purchases/{id}` | 200 | 200 | Conforme |
| CT37 | `GET /purchases/{id}` | 400 | 400 | Conforme |
| CT38 | `GET /purchases/{id}` | 401 | 401 | Conforme |
| CT39 | `GET /purchases/{id}` | 404 | 404 | Conforme |

## Possíveis erros e observações gerais

- **Nenhuma resposta violou o schema documentado.** Todas as 38 respostas executadas estão conformes.
- **Schemas permissivos (contrato fraco).** `User`, `Product`, `Purchase`, `PurchaseItem`, `LoginResponse` e `Health` não declaram `required`. Nenhum schema declara `additionalProperties: false`. Na prática, um objeto vazio `{}` seria aceito como `Product` válido. A conformidade obtida, portanto, garante tipos e enums, mas não garante a presença dos campos.
- **`Error.details` genérico.** Está documentado como `array` de `object` sem propriedades. O formato real varia por erro: `{ field, message }` na validação (400) e `{ productId, productName, requested, available, message }` no estoque insuficiente (422). Esse formato não é verificável pelo schema.
- **`details` ausente nos erros 401, 403, 404 e 409.** É opcional no schema, portanto conforme. Fica registrado apenas para conhecimento.
- **Health 503 não testado (CT02).** Pela leitura de `src/services/healthService.js`, quando o banco falha, `checks.database` traz um campo `error` e não traz `records`. O campo `error` não está documentado no schema `Health`.

## Detalhamento por teste

### CT01 - Health - API saudável

**Operação:** `GET /health` · **Status esperado:** 200 · **Status recebido:** 200 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/health",
  "headers": {}
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "status": {
      "type": "string",
      "enum": [
        "healthy",
        "unhealthy"
      ]
    },
    "version": {
      "type": "string"
    },
    "timestamp": {
      "type": "string",
      "format": "date-time"
    },
    "startedAt": {
      "type": "string",
      "format": "date-time"
    },
    "uptimeSeconds": {
      "type": "integer"
    },
    "checks": {
      "type": "object",
      "properties": {
        "database": {
          "type": "object",
          "properties": {
            "status": {
              "type": "string",
              "enum": [
                "up",
                "down"
              ]
            },
            "records": {
              "type": "object",
              "properties": {
                "users": {
                  "type": "integer"
                },
                "products": {
                  "type": "integer"
                },
                "purchases": {
                  "type": "integer"
                }
              }
            }
          }
        },
        "memory": {
          "type": "object",
          "properties": {
            "status": {
              "type": "string",
              "enum": [
                "up",
                "down"
              ]
            },
            "rssMB": {
              "type": "number"
            },
            "heapUsedMB": {
              "type": "number"
            }
          }
        }
      }
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "status": "healthy",
  "version": "1.0.0",
  "timestamp": "2026-12-03T00:31:42.360Z",
  "startedAt": "2026-12-03T00:29:27.933Z",
  "uptimeSeconds": 143,
  "checks": {
    "database": {
      "status": "up",
      "records": {
        "users": 3,
        "products": 9,
        "purchases": 3
      }
    },
    "memory": {
      "status": "up",
      "rssMB": 58.63,
      "heapUsedMB": 10.61
    }
  }
}
```

**4) Possíveis erros identificados:** nenhum.

### CT02 - Health - API com verificação falhando

**Operação:** `GET /health` · **Status esperado:** 503 · **Resultado:** Não executado

O status 503 só é devolvido quando o banco em memória deixa de responder. Não há como provocar essa condição por requisição com a API de pé, então o teste foi registrado e não executado.

**JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "status": {
      "type": "string",
      "enum": [
        "healthy",
        "unhealthy"
      ]
    },
    "version": {
      "type": "string",
      "example": "1.0.0"
    },
    "timestamp": {
      "type": "string",
      "format": "date-time"
    },
    "startedAt": {
      "type": "string",
      "format": "date-time"
    },
    "uptimeSeconds": {
      "type": "integer",
      "example": 42
    },
    "checks": {
      "type": "object",
      "properties": {
        "database": {
          "type": "object",
          "properties": {
            "status": {
              "type": "string",
              "enum": [
                "up",
                "down"
              ]
            },
            "records": {
              "type": "object",
              "properties": {
                "users": {
                  "type": "integer"
                },
                "products": {
                  "type": "integer"
                },
                "purchases": {
                  "type": "integer"
                }
              }
            }
          }
        },
        "memory": {
          "type": "object",
          "properties": {
            "status": {
              "type": "string",
              "enum": [
                "up",
                "down"
              ]
            },
            "rssMB": {
              "type": "number"
            },
            "heapUsedMB": {
              "type": "number"
            }
          }
        }
      }
    }
  }
}
```

### CT03 - Cadastro de usuário com sucesso

**Operação:** `POST /users/register` · **Status esperado:** 201 · **Status recebido:** 201 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/users/register",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "name": "Ana Costa",
    "email": "ana.1796257902338@compras.com",
    "password": "Ana@123"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "name": {
      "type": "string"
    },
    "email": {
      "type": "string"
    },
    "role": {
      "type": "string",
      "enum": [
        "admin",
        "customer"
      ]
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "id": 4,
  "name": "Ana Costa",
  "email": "ana.1796257902338@compras.com",
  "role": "customer",
  "createdAt": "2026-12-03T00:31:42.449Z"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT04 - Cadastro com e-mail inválido

**Operação:** `POST /users/register` · **Status esperado:** 400 · **Status recebido:** 400 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/users/register",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "name": "Ana Costa",
    "email": "email-invalido",
    "password": "Ana@123"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Dados de cadastro inválidos",
  "details": [
    {
      "field": "email",
      "message": "E-mail é obrigatório e deve ser válido"
    }
  ],
  "requestId": "a44084d3-5abb-490a-9d1e-643eb5c13529"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT05 - Cadastro com e-mail já existente

**Operação:** `POST /users/register` · **Status esperado:** 409 · **Status recebido:** 409 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/users/register",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "name": "Maria Silva",
    "email": "maria@compras.com",
    "password": "Maria@123"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "CONFLICT",
  "message": "E-mail já cadastrado",
  "requestId": "95ac83cf-200d-4f0f-bf0a-d7ec8e416160"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT06 - Login com sucesso

**Operação:** `POST /users/login` · **Status esperado:** 200 · **Status recebido:** 200 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/users/login",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "email": "maria@compras.com",
    "password": "Maria@123"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "token": {
      "type": "string",
      "description": "Token JWT"
    },
    "tokenType": {
      "type": "string"
    },
    "expiresIn": {
      "type": "string"
    },
    "user": {
      "type": "object",
      "properties": {
        "id": {
          "type": "integer"
        },
        "name": {
          "type": "string"
        },
        "email": {
          "type": "string"
        },
        "role": {
          "type": "string",
          "enum": [
            "admin",
            "customer"
          ]
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        }
      }
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjIsImVtYWlsIjoibWFyaWFAY29tcHJhcy5jb20iLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3OTYyNTc5MDIsImV4cCI6MTc5NjI2MTUwMn0.Up1CRfO08FwW6WgzO9dWWESv8plz6r9tutyqrtclPjg",
  "tokenType": "Bearer",
  "expiresIn": "1h",
  "user": {
    "id": 2,
    "name": "Maria Silva",
    "email": "maria@compras.com",
    "role": "customer",
    "createdAt": "2026-12-03T00:29:32.601Z"
  }
}
```

**4) Possíveis erros identificados:** nenhum.

### CT07 - Login sem senha

**Operação:** `POST /users/login` · **Status esperado:** 400 · **Status recebido:** 400 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/users/login",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "email": "maria@compras.com"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Dados de login inválidos",
  "details": [
    {
      "field": "password",
      "message": "Senha é obrigatória"
    }
  ],
  "requestId": "ec617015-7426-4175-a65f-0deeaffd503f"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT08 - Login com senha errada

**Operação:** `POST /users/login` · **Status esperado:** 401 · **Status recebido:** 401 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/users/login",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "email": "maria@compras.com",
    "password": "Errada@123"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "UNAUTHORIZED",
  "message": "E-mail ou senha inválidos",
  "requestId": "84234e35-6c74-41e7-87ed-e3a67d1f2065"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT09 - Usuário autenticado

**Operação:** `GET /users/me` · **Status esperado:** 200 · **Status recebido:** 200 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/users/me",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "name": {
      "type": "string"
    },
    "email": {
      "type": "string"
    },
    "role": {
      "type": "string",
      "enum": [
        "admin",
        "customer"
      ]
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "id": 2,
  "name": "Maria Silva",
  "email": "maria@compras.com",
  "role": "customer",
  "createdAt": "2026-12-03T00:29:32.601Z"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT10 - Usuário autenticado sem token válido

**Operação:** `GET /users/me` · **Status esperado:** 401 · **Status recebido:** 401 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/users/me",
  "headers": {
    "Authorization": "Bearer <token inválido>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "UNAUTHORIZED",
  "message": "Token inválido",
  "requestId": "32d6e131-f69c-4732-8644-8347a1254319"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT11 - Listar produtos

**Operação:** `GET /products` · **Status esperado:** 200 · **Status recebido:** 200 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/products",
  "headers": {}
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer"
      },
      "name": {
        "type": "string"
      },
      "description": {
        "type": "string"
      },
      "category": {
        "type": "string"
      },
      "price": {
        "type": "number"
      },
      "stock": {
        "type": "integer"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
[
  {
    "id": 1,
    "name": "Arroz Integral 1kg",
    "description": "Arroz integral tipo 1",
    "category": "alimentos",
    "price": 8.9,
    "stock": 100,
    "createdAt": "2026-12-03T00:29:32.645Z",
    "updatedAt": "2026-12-03T00:29:32.645Z"
  },
  {
    "id": 2,
    "name": "Feijão Carioca 1kg",
    "description": "Feijão carioca tipo 1",
    "category": "alimentos",
    "price": 7.5,
    "stock": 80,
    "createdAt": "2026-12-03T00:29:32.648Z",
    "updatedAt": "2026-12-03T00:29:32.648Z"
  },
  {
    "id": 3,
    "name": "Café Torrado 500g",
    "description": "Café torrado e moído",
    "category": "alimentos",
    "price": 18.9,
    "stock": 50,
    "createdAt": "2026-12-03T00:29:32.650Z",
    "updatedAt": "2026-12-03T00:29:32.650Z"
  },
  {
    "id": 4,
    "name": "Leite Integral 1L",
    "description": "Leite UHT integral",
    "category": "bebidas",
    "price": 5.49,
    "stock": 120,
    "createdAt": "2026-12-03T00:29:32.652Z",
    "updatedAt": "2026-12-03T00:29:32.652Z"
  },
  {
    "id": 5,
    "name": "Suco de Laranja 1L",
    "description": "Suco natural integral",
    "category": "bebidas",
    "price": 9.99,
    "stock": 40,
    "createdAt": "2026-12-03T00:29:32.654Z",
    "updatedAt": "2026-12-03T00:29:32.654Z"
  },
  {
    "id": 6,
    "name": "Detergente 500ml",
    "description": "Detergente neutro",
    "category": "limpeza",
    "price": 2.79,
    "stock": 200,
    "createdAt": "2026-12-03T00:29:32.656Z",
    "updatedAt": "2026-12-03T00:29:32.656Z"
  },
  {
    "id": 7,
    "name": "Sabão em Pó 1kg",
    "description": "Sabão em pó multiação",
    "category": "limpeza",
    "price": 15.9,
    "stock": 30,
    "createdAt": "2026-12-03T00:29:32.659Z",
    "updatedAt": "2026-12-03T00:29:32.659Z"
  },
  {
    "id": 8,
    "name": "Papel Higiênico 12un",
    "description": "Folha dupla, 12 rolos",
    "category": "higiene",
    "price": 21.9,
    "stock": 3,
    "createdAt": "2026-12-03T00:29:32.661Z",
    "updatedAt": "2026-12-03T00:29:32.661Z"
  },
  {
    "id": 9,
    "name": "Creme Dental 90g",
    "description": "Proteção anticáries",
    "category": "higiene",
    "price": 4.99,
    "stock": 0,
    "createdAt": "2026-12-03T00:29:32.664Z",
    "updatedAt": "2026-12-03T00:29:32.664Z"
  }
]
```

**4) Possíveis erros identificados:** nenhum.

### CT12 - Cadastrar produto (admin)

**Operação:** `POST /products` · **Status esperado:** 201 · **Status recebido:** 201 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/products",
  "headers": {
    "Authorization": "Bearer <token admin>",
    "Content-Type": "application/json"
  },
  "body": {
    "name": "Azeite Extra Virgem 500ml",
    "description": "Azeite português",
    "category": "alimentos",
    "price": 39.9,
    "stock": 25
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "name": {
      "type": "string"
    },
    "description": {
      "type": "string"
    },
    "category": {
      "type": "string"
    },
    "price": {
      "type": "number"
    },
    "stock": {
      "type": "integer"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    },
    "updatedAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "id": 10,
  "name": "Azeite Extra Virgem 500ml",
  "description": "Azeite português",
  "category": "alimentos",
  "price": 39.9,
  "stock": 25,
  "createdAt": "2026-12-03T00:31:43.027Z",
  "updatedAt": "2026-12-03T00:31:43.027Z"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT13 - Cadastrar produto com dados inválidos

**Operação:** `POST /products` · **Status esperado:** 400 · **Status recebido:** 400 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/products",
  "headers": {
    "Authorization": "Bearer <token admin>",
    "Content-Type": "application/json"
  },
  "body": {
    "name": "A",
    "price": -1,
    "stock": -1
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Dados do produto inválidos",
  "details": [
    {
      "field": "name",
      "message": "Nome é obrigatório e deve ter entre 2 e 120 caracteres"
    },
    {
      "field": "price",
      "message": "Preço é obrigatório e deve ser um número maior que zero"
    },
    {
      "field": "stock",
      "message": "Estoque é obrigatório e deve ser um inteiro maior ou igual a zero"
    }
  ],
  "requestId": "24e72f32-0e43-4019-8559-f6dbdae7fd41"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT14 - Cadastrar produto sem token válido

**Operação:** `POST /products` · **Status esperado:** 401 · **Status recebido:** 401 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/products",
  "headers": {
    "Authorization": "Bearer <token inválido>",
    "Content-Type": "application/json"
  },
  "body": {
    "name": "Produto X",
    "price": 10,
    "stock": 1
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "UNAUTHORIZED",
  "message": "Token inválido",
  "requestId": "69c9ea1c-2354-4e36-be4f-6bf835174e78"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT15 - Cadastrar produto como customer

**Operação:** `POST /products` · **Status esperado:** 403 · **Status recebido:** 403 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/products",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>",
    "Content-Type": "application/json"
  },
  "body": {
    "name": "Produto X",
    "price": 10,
    "stock": 1
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "FORBIDDEN",
  "message": "Você não tem permissão para acessar este recurso",
  "requestId": "45f632ed-1dd2-496f-b4e9-18a38bd93a56"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT16 - Detalhar produto existente

**Operação:** `GET /products/{id}` · **Status esperado:** 200 · **Status recebido:** 200 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/products/1",
  "headers": {}
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "name": {
      "type": "string"
    },
    "description": {
      "type": "string"
    },
    "category": {
      "type": "string"
    },
    "price": {
      "type": "number"
    },
    "stock": {
      "type": "integer"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    },
    "updatedAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "id": 1,
  "name": "Arroz Integral 1kg",
  "description": "Arroz integral tipo 1",
  "category": "alimentos",
  "price": 8.9,
  "stock": 100,
  "createdAt": "2026-12-03T00:29:32.645Z",
  "updatedAt": "2026-12-03T00:29:32.645Z"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT17 - Detalhar produto com id não numérico

**Operação:** `GET /products/{id}` · **Status esperado:** 400 · **Status recebido:** 400 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/products/abc",
  "headers": {}
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "VALIDATION_ERROR",
  "message": "O id deve ser um número inteiro positivo",
  "details": [
    {
      "field": "id",
      "message": "O id deve ser um número inteiro positivo"
    }
  ],
  "requestId": "da2d1647-7572-4a58-8a92-3a3c544eb99b"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT18 - Detalhar produto inexistente

**Operação:** `GET /products/{id}` · **Status esperado:** 404 · **Status recebido:** 404 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/products/99999",
  "headers": {}
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "NOT_FOUND",
  "message": "Produto não encontrado",
  "requestId": "e7720669-4eac-4ce4-a1b6-bec29266f444"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT19 - Atualizar produto (admin)

**Operação:** `PUT /products/{id}` · **Status esperado:** 200 · **Status recebido:** 200 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "PUT",
  "url": "http://localhost:3000/products/10",
  "headers": {
    "Authorization": "Bearer <token admin>",
    "Content-Type": "application/json"
  },
  "body": {
    "price": 41.5,
    "stock": 30
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "name": {
      "type": "string"
    },
    "description": {
      "type": "string"
    },
    "category": {
      "type": "string"
    },
    "price": {
      "type": "number"
    },
    "stock": {
      "type": "integer"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    },
    "updatedAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "id": 10,
  "name": "Azeite Extra Virgem 500ml",
  "description": "Azeite português",
  "category": "alimentos",
  "price": 41.5,
  "stock": 30,
  "createdAt": "2026-12-03T00:31:43.027Z",
  "updatedAt": "2026-12-03T00:31:43.438Z"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT20 - Atualizar produto com dados inválidos

**Operação:** `PUT /products/{id}` · **Status esperado:** 400 · **Status recebido:** 400 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "PUT",
  "url": "http://localhost:3000/products/10",
  "headers": {
    "Authorization": "Bearer <token admin>",
    "Content-Type": "application/json"
  },
  "body": {
    "price": -5
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Dados do produto inválidos",
  "details": [
    {
      "field": "price",
      "message": "Preço é obrigatório e deve ser um número maior que zero"
    }
  ],
  "requestId": "2aada5d2-8922-47df-a869-a7d2f70e6b56"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT21 - Atualizar produto sem token válido

**Operação:** `PUT /products/{id}` · **Status esperado:** 401 · **Status recebido:** 401 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "PUT",
  "url": "http://localhost:3000/products/10",
  "headers": {
    "Authorization": "Bearer <token inválido>",
    "Content-Type": "application/json"
  },
  "body": {
    "price": 41.5
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "UNAUTHORIZED",
  "message": "Token inválido",
  "requestId": "edf75cb8-96df-4780-b8ec-c97c055d22af"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT22 - Atualizar produto como customer

**Operação:** `PUT /products/{id}` · **Status esperado:** 403 · **Status recebido:** 403 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "PUT",
  "url": "http://localhost:3000/products/10",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>",
    "Content-Type": "application/json"
  },
  "body": {
    "price": 41.5
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "FORBIDDEN",
  "message": "Você não tem permissão para acessar este recurso",
  "requestId": "5010a186-2936-4008-8adc-6610dfc5349b"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT23 - Atualizar produto inexistente

**Operação:** `PUT /products/{id}` · **Status esperado:** 404 · **Status recebido:** 404 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "PUT",
  "url": "http://localhost:3000/products/99999",
  "headers": {
    "Authorization": "Bearer <token admin>",
    "Content-Type": "application/json"
  },
  "body": {
    "price": 41.5
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "NOT_FOUND",
  "message": "Produto não encontrado",
  "requestId": "11b24f23-7c3b-412e-ada4-4429a3820c4b"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT24 - Remover produto (admin)

**Operação:** `DELETE /products/{id}` · **Status esperado:** 204 · **Status recebido:** 204 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "DELETE",
  "url": "http://localhost:3000/products/10",
  "headers": {
    "Authorization": "Bearer <token admin>"
  }
}
```

**2) JSON Schema esperado:**

_O Swagger não documenta corpo para este status._

**3) Corpo da resposta (Content-Type: nenhum):**

_Sem corpo._

**4) Possíveis erros identificados:** nenhum.

### CT25 - Remover produto com id não numérico

**Operação:** `DELETE /products/{id}` · **Status esperado:** 400 · **Status recebido:** 400 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "DELETE",
  "url": "http://localhost:3000/products/abc",
  "headers": {
    "Authorization": "Bearer <token admin>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "VALIDATION_ERROR",
  "message": "O id deve ser um número inteiro positivo",
  "details": [
    {
      "field": "id",
      "message": "O id deve ser um número inteiro positivo"
    }
  ],
  "requestId": "f0736a8b-015c-4739-996f-1c2a38773883"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT26 - Remover produto sem token válido

**Operação:** `DELETE /products/{id}` · **Status esperado:** 401 · **Status recebido:** 401 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "DELETE",
  "url": "http://localhost:3000/products/10",
  "headers": {
    "Authorization": "Bearer <token inválido>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "UNAUTHORIZED",
  "message": "Token inválido",
  "requestId": "ee44bb54-1a89-4875-94f8-153e85839ef9"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT27 - Remover produto como customer

**Operação:** `DELETE /products/{id}` · **Status esperado:** 403 · **Status recebido:** 403 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "DELETE",
  "url": "http://localhost:3000/products/10",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "FORBIDDEN",
  "message": "Você não tem permissão para acessar este recurso",
  "requestId": "ea0cd728-fadd-4ccf-841a-2868841b5693"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT28 - Remover produto inexistente

**Operação:** `DELETE /products/{id}` · **Status esperado:** 404 · **Status recebido:** 404 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "DELETE",
  "url": "http://localhost:3000/products/99999",
  "headers": {
    "Authorization": "Bearer <token admin>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "NOT_FOUND",
  "message": "Produto não encontrado",
  "requestId": "1729769a-7bcb-4b25-a562-617633a88484"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT29 - Realizar compra com sucesso

**Operação:** `POST /purchases` · **Status esperado:** 201 · **Status recebido:** 201 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>",
    "Content-Type": "application/json"
  },
  "body": {
    "items": [
      {
        "productId": 1,
        "quantity": 2
      },
      {
        "productId": 4,
        "quantity": 3
      }
    ],
    "paymentMethod": "pix"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "userId": {
      "type": "integer"
    },
    "items": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "productId": {
            "type": "integer"
          },
          "productName": {
            "type": "string",
            "description": "Nome do produto no momento da compra"
          },
          "unitPrice": {
            "type": "number",
            "description": "Preço do produto no momento da compra"
          },
          "quantity": {
            "type": "integer"
          },
          "subtotal": {
            "type": "number"
          }
        }
      }
    },
    "paymentMethod": {
      "type": "string",
      "enum": [
        "pix",
        "credit_card",
        "debit_card",
        "boleto"
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "paid"
      ]
    },
    "totalItems": {
      "type": "integer"
    },
    "total": {
      "type": "number"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "id": 4,
  "userId": 2,
  "items": [
    {
      "productId": 1,
      "productName": "Arroz Integral 1kg",
      "unitPrice": 8.9,
      "quantity": 2,
      "subtotal": 17.8
    },
    {
      "productId": 4,
      "productName": "Leite Integral 1L",
      "unitPrice": 5.49,
      "quantity": 3,
      "subtotal": 16.47
    }
  ],
  "paymentMethod": "pix",
  "status": "paid",
  "totalItems": 5,
  "total": 34.27,
  "createdAt": "2026-12-03T00:31:44.161Z"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT30 - Realizar compra com forma de pagamento inválida

**Operação:** `POST /purchases` · **Status esperado:** 400 · **Status recebido:** 400 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>",
    "Content-Type": "application/json"
  },
  "body": {
    "items": [
      {
        "productId": 1,
        "quantity": 1
      }
    ],
    "paymentMethod": "dinheiro"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Dados da compra inválidos",
  "details": [
    {
      "field": "paymentMethod",
      "message": "Forma de pagamento deve ser uma de: pix, credit_card, debit_card, boleto"
    }
  ],
  "requestId": "173616ab-2173-426c-aea3-dd60dc607764"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT31 - Realizar compra sem token válido

**Operação:** `POST /purchases` · **Status esperado:** 401 · **Status recebido:** 401 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Authorization": "Bearer <token inválido>",
    "Content-Type": "application/json"
  },
  "body": {
    "items": [
      {
        "productId": 1,
        "quantity": 1
      }
    ],
    "paymentMethod": "pix"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "UNAUTHORIZED",
  "message": "Token inválido",
  "requestId": "9fd54875-3903-46f4-8ec5-b4f1b9a76683"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT32 - Realizar compra com produto inexistente

**Operação:** `POST /purchases` · **Status esperado:** 404 · **Status recebido:** 404 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>",
    "Content-Type": "application/json"
  },
  "body": {
    "items": [
      {
        "productId": 99999,
        "quantity": 1
      }
    ],
    "paymentMethod": "pix"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "NOT_FOUND",
  "message": "Um ou mais produtos não foram encontrados",
  "details": [
    {
      "productId": 99999,
      "message": "Produto não encontrado"
    }
  ],
  "requestId": "6b6cc08d-12a3-4398-b562-2077be7c00ff"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT33 - Realizar compra sem estoque

**Operação:** `POST /purchases` · **Status esperado:** 422 · **Status recebido:** 422 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "POST",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>",
    "Content-Type": "application/json"
  },
  "body": {
    "items": [
      {
        "productId": 9,
        "quantity": 1
      }
    ],
    "paymentMethod": "pix"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "UNPROCESSABLE_ENTITY",
  "message": "Estoque insuficiente para um ou mais produtos",
  "details": [
    {
      "productId": 9,
      "productName": "Creme Dental 90g",
      "requested": 1,
      "available": 0,
      "message": "Estoque insuficiente"
    }
  ],
  "requestId": "f27fdca3-825d-4c3c-a5ef-43fcc3e560a1"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT34 - Listar compras

**Operação:** `GET /purchases` · **Status esperado:** 200 · **Status recebido:** 200 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer"
      },
      "userId": {
        "type": "integer"
      },
      "items": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "productId": {
              "type": "integer"
            },
            "productName": {
              "type": "string",
              "description": "Nome do produto no momento da compra"
            },
            "unitPrice": {
              "type": "number",
              "description": "Preço do produto no momento da compra"
            },
            "quantity": {
              "type": "integer"
            },
            "subtotal": {
              "type": "number"
            }
          }
        }
      },
      "paymentMethod": {
        "type": "string",
        "enum": [
          "pix",
          "credit_card",
          "debit_card",
          "boleto"
        ]
      },
      "status": {
        "type": "string",
        "enum": [
          "paid"
        ]
      },
      "totalItems": {
        "type": "integer"
      },
      "total": {
        "type": "number"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
[
  {
    "id": 1,
    "userId": 2,
    "items": [
      {
        "productId": 1,
        "productName": "Arroz Integral 1kg",
        "unitPrice": 8.9,
        "quantity": 2,
        "subtotal": 17.8
      },
      {
        "productId": 2,
        "productName": "Feijão Carioca 1kg",
        "unitPrice": 7.5,
        "quantity": 1,
        "subtotal": 7.5
      },
      {
        "productId": 4,
        "productName": "Leite Integral 1L",
        "unitPrice": 5.49,
        "quantity": 6,
        "subtotal": 32.94
      }
    ],
    "paymentMethod": "pix",
    "status": "paid",
    "totalItems": 9,
    "total": 58.24,
    "createdAt": "2026-11-20T14:30:00.000Z"
  },
  {
    "id": 2,
    "userId": 2,
    "items": [
      {
        "productId": 3,
        "productName": "Café Torrado 500g",
        "unitPrice": 18.9,
        "quantity": 1,
        "subtotal": 18.9
      },
      {
        "productId": 6,
        "productName": "Detergente 500ml",
        "unitPrice": 2.79,
        "quantity": 3,
        "subtotal": 8.37
      }
    ],
    "paymentMethod": "credit_card",
    "status": "paid",
    "totalItems": 4,
    "total": 27.27,
    "createdAt": "2026-11-25T10:00:00.000Z"
  },
  {
    "id": 4,
    "userId": 2,
    "items": [
      {
        "productId": 1,
        "productName": "Arroz Integral 1kg",
        "unitPrice": 8.9,
        "quantity": 2,
        "subtotal": 17.8
      },
      {
        "productId": 4,
        "productName": "Leite Integral 1L",
        "unitPrice": 5.49,
        "quantity": 3,
        "subtotal": 16.47
      }
    ],
    "paymentMethod": "pix",
    "status": "paid",
    "totalItems": 5,
    "total": 34.27,
    "createdAt": "2026-12-03T00:31:44.161Z"
  }
]
```

**4) Possíveis erros identificados:** nenhum.

### CT35 - Listar compras sem token válido

**Operação:** `GET /purchases` · **Status esperado:** 401 · **Status recebido:** 401 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases",
  "headers": {
    "Authorization": "Bearer <token inválido>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "UNAUTHORIZED",
  "message": "Token inválido",
  "requestId": "d53a544c-13f4-4c56-b646-29d8aed3691b"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT36 - Detalhar compra própria

**Operação:** `GET /purchases/{id}` · **Status esperado:** 200 · **Status recebido:** 200 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases/1",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "userId": {
      "type": "integer"
    },
    "items": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "productId": {
            "type": "integer"
          },
          "productName": {
            "type": "string",
            "description": "Nome do produto no momento da compra"
          },
          "unitPrice": {
            "type": "number",
            "description": "Preço do produto no momento da compra"
          },
          "quantity": {
            "type": "integer"
          },
          "subtotal": {
            "type": "number"
          }
        }
      }
    },
    "paymentMethod": {
      "type": "string",
      "enum": [
        "pix",
        "credit_card",
        "debit_card",
        "boleto"
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "paid"
      ]
    },
    "totalItems": {
      "type": "integer"
    },
    "total": {
      "type": "number"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "id": 1,
  "userId": 2,
  "items": [
    {
      "productId": 1,
      "productName": "Arroz Integral 1kg",
      "unitPrice": 8.9,
      "quantity": 2,
      "subtotal": 17.8
    },
    {
      "productId": 2,
      "productName": "Feijão Carioca 1kg",
      "unitPrice": 7.5,
      "quantity": 1,
      "subtotal": 7.5
    },
    {
      "productId": 4,
      "productName": "Leite Integral 1L",
      "unitPrice": 5.49,
      "quantity": 6,
      "subtotal": 32.94
    }
  ],
  "paymentMethod": "pix",
  "status": "paid",
  "totalItems": 9,
  "total": 58.24,
  "createdAt": "2026-11-20T14:30:00.000Z"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT37 - Detalhar compra com id não numérico

**Operação:** `GET /purchases/{id}` · **Status esperado:** 400 · **Status recebido:** 400 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases/abc",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "VALIDATION_ERROR",
  "message": "O id deve ser um número inteiro positivo",
  "details": [
    {
      "field": "id",
      "message": "O id deve ser um número inteiro positivo"
    }
  ],
  "requestId": "1d0fe198-b75d-455e-a150-1c284d809b4a"
}
```

**4) Possíveis erros identificados:** nenhum.

### CT38 - Detalhar compra sem token válido

**Operação:** `GET /purchases/{id}` · **Status esperado:** 401 · **Status recebido:** 401 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases/1",
  "headers": {
    "Authorization": "Bearer <token inválido>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "UNAUTHORIZED",
  "message": "Token inválido",
  "requestId": "7b278d23-de25-4475-b19b-735c320be08d"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta

### CT39 - Detalhar compra inexistente

**Operação:** `GET /purchases/{id}` · **Status esperado:** 404 · **Status recebido:** 404 · **Resultado:** Conforme

**1) Requisição enviada:**

```json
{
  "method": "GET",
  "url": "http://localhost:3000/purchases/99999",
  "headers": {
    "Authorization": "Bearer <token maria (customer)>"
  }
}
```

**2) JSON Schema esperado:**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string",
      "description": "Código estável do erro"
    },
    "message": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "object"
      }
    },
    "requestId": {
      "type": "string",
      "description": "Id da requisição, também presente nos logs e no header X-Request-Id"
    }
  },
  "required": [
    "error",
    "message"
  ]
}
```

**3) Corpo da resposta (Content-Type: application/json; charset=utf-8):**

```json
{
  "error": "NOT_FOUND",
  "message": "Compra não encontrada",
  "requestId": "1eae7822-edb0-4da4-87a2-ae4537f3e324"
}
```

**4) Possíveis erros identificados:** nenhum.

Observações:

- $.details: propriedade documentada (opcional) ausente na resposta
