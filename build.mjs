// Gera data/*.json a partir dos repositórios irmãos (clones locais).
// Uso: node build.mjs <caminho ofs-libs> <caminho ofs-ferramentas/workbench/exemplos/rosetta>
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join, basename } from "node:path";

const [libs, rosetta] = process.argv.slice(2);
if (!libs || !rosetta) {
  console.error("uso: node build.mjs <ofs-libs> <ofs-ferramentas/workbench/exemplos/rosetta>");
  process.exit(1);
}
mkdirSync("data", { recursive: true });

// Catálogo: pacotes publicados no registry do Quarry
const registry = JSON.parse(readFileSync(join(libs, "registry.json"), "utf8"));
const pacotes = registry.packages.map((p) => ({
  nome: p.name,
  descricao: p.description,
  versao: p.channels?.latest ?? null,
  tags: p.tags ?? [],
}));
writeFileSync("data/catalogo.json", JSON.stringify({ total: pacotes.length, pacotes }, null, 2));

// Rosetta: cada .ofs com o .expected ao lado
const exercicios = readdirSync(rosetta)
  .filter((f) => f.endsWith(".ofs"))
  .sort()
  .map((f) => {
    const base = basename(f, ".ofs");
    return {
      nome: base,
      codigo: readFileSync(join(rosetta, f), "utf8"),
      esperado: readFileSync(join(rosetta, base + ".expected"), "utf8"),
    };
  });
writeFileSync("data/rosetta.json", JSON.stringify({ exercicios }, null, 2));

console.log(`catálogo: ${pacotes.length} pacotes; rosetta: ${exercicios.length} exercícios`);
