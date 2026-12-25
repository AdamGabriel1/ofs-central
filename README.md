# OFS Central

Página estática que reúne o ecossistema da linguagem **OFS (Obsidian Fault Script)** em um só lugar:

- **Playground** no navegador (WebAssembly), com o [ofsplay](https://github.com/AdamGabriel1/ofsplay);
- **Catálogo** de bibliotecas publicadas no Quarry, a partir do [ofs-libs](https://github.com/AdamGabriel1/ofs-libs);
- **Exercícios Rosetta Code** com código e saída esperada, a partir do [ofs-ferramentas](https://github.com/AdamGabriel1/ofs-ferramentas/tree/main/workbench/exemplos/rosetta);
- **Desempenho** da linguagem e das bibliotecas, com o histórico publicado pelo [ofsbench, no ofs-ferramentas](https://github.com/AdamGabriel1/ofs-ferramentas/tree/main/workbench/ferramentas-node/ofsbench).

Publicada em: https://adamgabriel1.github.io/ofs-central/

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `index.html`, `app.js` | Interface e lógica da página (HTML, CSS e JS puros) |
| `data/catalogo.json` | Catálogo de pacotes (gerado) |
| `data/rosetta.json` | Exercícios Rosetta com saída esperada (gerado) |
| `relatorios/` | Relatório de desempenho e resultados brutos |
| `vendor/` | Bibliotecas de terceiros usadas pela página |
| `img/` | Imagens |
| `build.mjs` | Gera `data/*.json` a partir dos repositórios irmãos |

## Atualizar os dados

O `build.mjs` lê clones locais dos repositórios `ofs-libs` e `ofs-ferramentas`:

```bash
git clone https://github.com/AdamGabriel1/ofs-libs.git
git clone https://github.com/AdamGabriel1/ofs-ferramentas.git
node build.mjs ofs-libs ofs-ferramentas/workbench/exemplos/rosetta
```

Depois de rodar, confira as mudanças em `data/` e faça o commit.

## Histórico de desempenho

A página lê o histórico das branches `bench-historico` dos repositórios
`Obsidian-Fault-Script` e `ofs-libs`, pelo endereço `raw.githubusercontent.com`.
Se essas branches forem renomeadas ou apagadas, a seção de desempenho deixa de carregar.

## Ver localmente

A página usa `fetch`, então não funciona abrindo o arquivo direto (`file://`):

```bash
python3 -m http.server 8000
# acesse http://localhost:8000
```

## Publicar no GitHub Pages

Em **Settings → Pages**, escolha a branch `main` e a pasta `/ (root)`. O arquivo `.nojekyll` evita o processamento Jekyll.
