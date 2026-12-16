// Central OFS: catálogo, exercícios Rosetta com "Executar" (runner do ofsplay) e resumo.
const el = (tag, attrs = {}, texto = "") => {
  const n = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  if (texto) n.textContent = texto;
  return n;
};

// ---------- Catálogo ----------
fetch("data/catalogo.json")
  .then((r) => r.json())
  .then(({ total, pacotes }) => {
    document.getElementById("cat-total").textContent = total;
    const lista = document.getElementById("cat-lista");
    pacotes.forEach((p) => {
      const c = el("article", { class: "card" });
      c.append(el("h3", {}, p.nome), el("p", {}, p.descricao || ""));
      c.append(el("span", { class: "mono muted" }, p.versao ? `v${p.versao}` : ""));
      lista.append(c);
    });
  })
  .catch(() => {
    document.getElementById("cat-total").textContent = "—";
  });

// ---------- Rosetta ----------
const resumo = document.getElementById("ros-resumo");
const lista = document.getElementById("ros-lista");
const normaliza = (s) => s.replace(/\r\n/g, "\n").trimEnd();
let runnerPromise = null;
const runner = () =>
  (runnerPromise ??= import("./vendor/ofsplay/runner.js").then((m) =>
    m.criarRunner("vendor/ofsplay/interp/ofs-interp.wasm")
  ));

function marcar(linha, ok, texto) {
  const st = linha.querySelector(".status");
  st.className = "status " + (ok ? "ok" : "fail");
  st.textContent = texto;
}

async function executar(ex, linha) {
  const botao = linha.querySelector(".rodar");
  botao.disabled = true;
  marcar(linha, false, "executando…");
  linha.querySelector(".status").className = "status muted";
  try {
    const r = await (await runner()).executar(ex.codigo);
    const saida = linha.querySelector(".saida");
    saida.textContent = r.saida + (r.erros ? "\n[erros]\n" + r.erros : "");
    if (r.porTempo) return marcar(linha, false, "tempo esgotado");
    const ok = normaliza(r.saida) === normaliza(ex.esperado);
    marcar(linha, ok, ok ? "✓ saída confere" : "✗ saída diferente do esperado");
    return ok;
  } catch (e) {
    marcar(linha, false, "erro: " + e.message);
    return false;
  } finally {
    botao.disabled = false;
  }
}

fetch("data/rosetta.json")
  .then((r) => r.json())
  .then(({ exercicios }) => {
    exercicios.forEach((ex) => {
      const linha = el("details", { class: "ex" });
      const resumoEx = el("summary");
      resumoEx.append(el("strong", {}, ex.nome), el("span", { class: "status muted" }, "não executado"));
      const corpo = el("div", { class: "ex-body" });
      const botao = el("button", { class: "btn rodar", type: "button" }, "Executar");
      botao.addEventListener("click", (e) => { e.preventDefault(); executar(ex, linha); });
      corpo.append(
        el("p", { class: "muted" }, "Código (.ofs)"),
        el("pre", {}, ex.codigo),
        el("p", { class: "muted" }, "Saída esperada"),
        el("pre", {}, ex.esperado),
        el("p", { class: "muted" }, "Saída da execução"),
        el("pre", { class: "saida" }, ""),
        botao
      );
      linha.append(resumoEx, corpo);
      lista.append(linha);
    });

    document.getElementById("ros-todos").addEventListener("click", async () => {
      const botoes = [...lista.querySelectorAll(".ex")];
      let ok = 0;
      resumo.textContent = "executando…";
      for (const linha of botoes) {
        const ex = exercicios[botoes.indexOf(linha)];
        if (await executar(ex, linha)) ok++;
      }
      resumo.textContent = `${ok}/${botoes.length} conferem`;
    });
  })
  .catch(() => {
    document.getElementById("ros-aviso").hidden = false;
  });

// Sem servidor (file://) o worker não carrega: avisa cedo
if (location.protocol === "file:") document.getElementById("ros-aviso").hidden = false;
