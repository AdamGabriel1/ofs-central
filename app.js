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

// ---------- Histórico de desempenho ----------
const HIST = {
  "hist-linguagem": "https://raw.githubusercontent.com/AdamGabriel1/Obsidian-Fault-Script/bench-historico/historico.json",
  "hist-libs": "https://raw.githubusercontent.com/AdamGabriel1/ofs-libs/bench-historico/historico.json",
};

function grafico(alvo, entradas) {
  const W = 480, H = 180, pad = 28;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Gráfico do total de tempo por commit");
  svg.style.width = "100%";
  const vals = entradas.map((e) => e.total_ms);
  const max = Math.max(...vals) * 1.1 || 1;
  const x = (i) => pad + (entradas.length === 1 ? (W - 2 * pad) / 2 : (i * (W - 2 * pad)) / (entradas.length - 1));
  const y = (v) => H - pad - (v / max) * (H - 2 * pad);
  const ns = "http://www.w3.org/2000/svg";
  const mk = (tag, attrs) => { const n = document.createElementNS(ns, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  svg.append(mk("line", { x1: pad, y1: H - pad, x2: W - pad, y2: H - pad, stroke: "rgba(255,255,255,.2)" }));
  svg.append(mk("line", { x1: pad, y1: pad, x2: pad, y2: H - pad, stroke: "rgba(255,255,255,.2)" }));
  svg.append(mk("polyline", { points: entradas.map((e, i) => `${x(i)},${y(e.total_ms)}`).join(" "), fill: "none", stroke: "#c084fc", "stroke-width": 2 }));
  entradas.forEach((e, i) => {
    const c = mk("circle", { cx: x(i), cy: y(e.total_ms), r: 4, fill: "#7c3aed" });
    const t = document.createElementNS(ns, "title");
    t.textContent = `${e.commit.slice(0, 7)} · ${e.data.slice(0, 10)} · ${e.total_ms.toFixed(1)} ms`;
    c.append(t);
    svg.append(c);
  });
  const txt = mk("text", { x: pad, y: 14, fill: "#b3b3b3", "font-size": 11 });
  txt.textContent = `${max.toFixed(0)} ms (topo)`;
  svg.append(txt);
  alvo.replaceChildren(svg);
}

Object.entries(HIST).forEach(([id, url]) => {
  const alvo = document.getElementById(id);
  const info = document.getElementById(id + "-info");
  fetch(url)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => {
      const e = d.entradas;
      if (!e.length) { alvo.textContent = "Ainda sem medições."; return; }
      grafico(alvo, e);
      const ult = e[e.length - 1];
      info.textContent = `${e.length} medição(ões) · último commit ${ult.commit.slice(0, 7)} · ${ult.total_ms.toFixed(1)} ms`;
    })
    .catch(() => { alvo.textContent = "Não foi possível carregar o histórico."; });
});
