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

## Buscar um capítulo

```bash
npm run crawl -- \
  --url https://www.bibliaonline.com.br/acf/lv/1 \
  --translation acf \
  --translation-name "Almeida Corrigida Fiel" \
  --book leviticus \
  --book-name "Levítico" \
  --book-order 3
```

O número do capítulo vem do último segmento da URL. O JSON é gravado em `data/<translation-id>/<book-id>/<chapter>.json`; use `--output <diretório>` para escolher outra pasta.
