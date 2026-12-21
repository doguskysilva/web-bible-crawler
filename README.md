# Web Bible Crawler

Crawler para extrair capítulos da Bíblia Online e exportá-los como JSON.

## Desenvolvimento

- Requer Node.js 20.18.1 ou superior.
- Execute `npm test` para rodar os testes locais com Vitest.

Os testes usam um fixture HTML reduzido, baseado na estrutura atual da página de capítulo. A suíte não depende de uma requisição ao site.

## Formato dos dados

Cada arquivo representa um capítulo e segue este contrato:

```json
{
  "schemaVersion": 1,
  "translation": { "id": "acf", "name": "Almeida Corrigida Fiel" },
  "book": { "id": "leviticus", "name": "Levítico", "order": 3 },
  "chapter": 1,
  "verses": [
    { "number": 1, "text": "Texto do versículo" }
  ]
}
```

Identificadores são estáveis e usados em caminhos e integrações. Nomes são para exibição. Capítulo e números dos versículos são inteiros positivos.
