# Web Bible Crawler

Crawler de linha de comando para buscar um capítulo da Bíblia Online, extrair os versículos e salvá-los em JSON.

## Requisitos

- Node.js 22.12 ou superior.
- Acesso à internet para executar uma coleta.

## Instalação

```bash
npm ci
```

## Buscar um capítulo

Com o terminal interativo, rode o comando sem opções para preencher os dados guiado por prompts:

```bash
npm run crawl -- crawl chapter
```

Para scripts e automação, passe os metadados como opções. O capítulo é identificado pelo último segmento numérico da URL.

```bash
npm run crawl -- \
  crawl chapter \
  --url https://www.bibliaonline.com.br/acf/lv/1 \
  --translation acf \
  --translation-name "Almeida Corrigida Fiel" \
  --book leviticus \
  --book-name "Levítico" \
  --book-order 3
```

Por padrão, o resultado é salvo em `data/acf/leviticus/001.json`. Passe `--output <diretório>` para escolher outra pasta. Use `--no-interactive` para impedir prompts em scripts e ambientes automatizados. Execute `npm run crawl -- --help` ou `npm run crawl -- crawl --help` para ver as opções. O script compila o TypeScript para `dist/` antes de iniciar o comando.

Uma execução coleta um capítulo. Os metadados são informados pelo chamador, então o crawler pode ser usado com outros livros e traduções sem uma tabela interna de catálogo.

## Formato JSON

Cada arquivo contém um capítulo e segue este contrato:

```json
{
  "schemaVersion": 1,
  "translation": {
    "id": "acf",
    "name": "Almeida Corrigida Fiel"
  },
  "book": {
    "id": "leviticus",
    "name": "Levítico",
    "order": 3
  },
  "chapter": 1,
  "verses": [
    { "number": 1, "text": "Texto do versículo" }
  ]
}
```

IDs são identificadores estáveis usados no caminho do arquivo. Nomes são rótulos para exibição; capítulo, ordem do livro e números dos versículos são inteiros positivos.

## Estrutura do projeto

```text
src/
  bible/
    crawl-chapter.ts    # coordena busca, extração e gravação
    extract-chapter.ts  # converte o HTML em dados
    fetch-chapter.ts    # faz a requisição HTTP
    save-chapter.ts     # grava o JSON por capítulo
    types.ts            # tipos do contrato JSON
  cli-options.ts        # valida e normaliza as opções do comando
  cli.ts                # Commander, prompts Clack e entrada de linha de comando
dist/                   # JavaScript compilado, gerado pelo build
tests/
  fixtures/              # recorte reduzido do HTML real
  integration/           # fluxo com fetch simulado e arquivo temporário
  unit/                  # extração, requisição, validação e CLI
```

## Testes

```bash
npm test
```

Os testes usam Vitest. A suíte unitária não acessa a internet; o teste de integração simula a resposta HTTP e verifica o JSON gravado em uma pasta temporária.

```bash
npm run typecheck
npm run build
```

O GitHub Actions executa instalação limpa, typecheck, testes e build em pull requests para `main` e em pushes para `main`.

## Limitações

- O HTML da Bíblia Online pode mudar e exigir atualização do extrator e do fixture.
- O crawler coleta um capítulo por execução; para baixar um livro, o chamador precisa executar o comando para cada capítulo.
- A pasta `data/` é gerada e ignorada pelo Git.
