/* =========================================================
   Sinais e Sistemas — navegação entre as aulas
   Uma única lista (LESSONS) alimenta tudo:
     - a barra de abas no topo de todas as páginas;
     - o rodapé "anterior / próxima" (<nav class="pager"></nav>);
     - a lista de aulas da página inicial (<div data-lesson-list></div>).
   Lição nova: preencha "file" na entrada dela. Sem "file" = "em breve".
   Funciona aberto direto do computador (file://) e no GitHub Pages.
   ========================================================= */
(function () {
  "use strict";

  var LESSONS = [
    { n: 1, q: "Q2", title: "Período, ω₀ e leitura dos coeficientes", file: "lessons/0001-periodo-e-frequencia-fundamental.html" },
    { n: 2, q: "Q2", title: "Números complexos e o espectro Cₙ", file: "lessons/0002-numeros-complexos-e-espectro-cn.html" },
    { n: 3, q: "Q5", title: "Dos Cₙ de volta à série trigonométrica", file: "lessons/0003-dos-cn-de-volta-a-serie-trigonometrica.html" },
    { n: 4, q: "Q3 Q4", title: "Euler, círculo unitário e potências de W", file: "lessons/0004-euler-circulo-unitario-e-potencias-de-w.html" },
    { n: 5, q: "Q3", title: "DFT pela forma matricial", file: "lessons/0005-dft-pela-forma-matricial.html" },
    { n: 6, q: "Q4", title: "DFT inversa", file: "lessons/0006-dft-inversa.html" },
    { n: 7, q: "Q1", title: "Par, ímpar e as integrais da Q1", file: "lessons/0007-par-impar-e-integrais.html" },
    { n: 8, q: "Q1", title: "Cₙ de um sinal definido por partes", file: "lessons/0008-cn-de-sinal-definido-por-partes.html" },
    { n: 9, q: "Todas", title: "Simulado: as 5 questões sem consulta", file: "lessons/0009-simulado-das-5-questoes.html" }
  ];
  var DOCS = [
    { label: "Lista de questões", file: "Exercicios/questoes_sinais_e_sistemas.pdf" },
    { label: "Apostila 1: Série de Fourier (trigonométrica)", file: "Conteudo/15-sfourier1.pdf" },
    { label: "Apostila 2: Série complexa (Cₙ)", file: "Conteudo/15-sfourier2.pdf" },
    { label: "Apostila 3: DFT", file: "Conteudo/18-DFT.pdf" }
  ];

  /* raiz do site = pasta acima de assets/ (onde este script está) */
  var script = document.currentScript;
  var base = new URL("../", script ? script.src : location.href);
  function href(file) { return new URL(file, base).href; }
  function isHere(file) { return new URL(file, base).pathname === location.pathname; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var current = null;
  LESSONS.forEach(function (l) { if (l.file && isHere(l.file)) current = l; });

  function lessonItem(l) {
    var inner = '<span class="num">' + l.n + '</span><span class="ttl">' + esc(l.title) + '</span><span class="q">' + esc(l.q) + "</span>";
    if (!l.file) return '<span class="item soon" title="Em breve">' + inner + "</span>";
    var cur = current === l ? ' aria-current="page"' : "";
    return '<a class="item' + (current === l ? " current" : "") + '" href="' + href(l.file) + '"' + cur + ">" + inner + "</a>";
  }

  /* ---------- barra de abas ---------- */
  function buildTopbar() {
    var bar = document.createElement("header");
    bar.className = "topbar";
    var home = "index.html", form = "reference/formulario.html", sol = "reference/resolucao-das-questoes.html";
    var lessonsLabel = current ? "Lição " + current.n : "Lições";
    var html =
      '<div class="inner">' +
        '<a class="brand" href="' + href(home) + '">Sinais e Sistemas</a>' +
        '<nav class="tabs" aria-label="Navegação do curso">' +
          '<a class="tab' + (isHere(home) || location.pathname.endsWith("/") ? " current" : "") + '" href="' + href(home) + '">Início</a>' +
          '<details class="drop"><summary class="tab' + (current ? " current" : "") + '">' + lessonsLabel + ' <span class="caret">▾</span></summary>' +
            '<div class="menu" role="menu"><p class="menu-h">Aulas</p>' + LESSONS.map(lessonItem).join("") + "</div></details>" +
          '<a class="tab' + (isHere(form) ? " current" : "") + '" href="' + href(form) + '">Formulário</a>' +
          '<a class="tab' + (isHere(sol) ? " current" : "") + '" href="' + href(sol) + '">Resolução</a>' +
          '<details class="drop"><summary class="tab">Materiais <span class="caret">▾</span></summary>' +
            '<div class="menu" role="menu"><p class="menu-h">PDFs (abrem em outra aba)</p>' +
            DOCS.map(function (d) { return '<a class="item" target="_blank" rel="noopener" href="' + href(d.file) + '"><span class="ttl">' + esc(d.label) + "</span></a>"; }).join("") +
            "</div></details>" +
        "</nav>" +
      "</div>";
    bar.innerHTML = html;
    document.body.insertBefore(bar, document.body.firstChild);

    /* só um menu aberto por vez; fecha ao clicar fora ou com Esc */
    var drops = bar.querySelectorAll("details.drop");
    drops.forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) drops.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
    document.addEventListener("click", function (e) {
      drops.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") drops.forEach(function (d) { d.open = false; });
    });
  }

  /* ---------- rodapé anterior / próxima ---------- */
  function buildPager() {
    var pager = document.querySelector("nav.pager");
    if (!pager || !current) return;
    var i = LESSONS.indexOf(current), prev = LESSONS[i - 1], next = LESSONS[i + 1];
    var left = prev
      ? (prev.file ? '<a href="' + href(prev.file) + '">← Lição ' + prev.n + " · " + esc(prev.title) + "</a>" : "")
      : '<a href="' + href("index.html") + '">← Início do curso</a>';
    var right = next
      ? (next.file
          ? '<a href="' + href(next.file) + '">Próxima: Lição ' + next.n + " · " + esc(next.title) + " →</a>"
          : '<span class="muted">Próxima (em breve): Lição ' + next.n + " · " + esc(next.title) + "</span>")
      : "";
    pager.innerHTML = "<span>" + left + "</span><span>" + right + "</span>";
  }

  /* ---------- lista completa (página inicial) ---------- */
  function buildLists() {
    document.querySelectorAll("[data-lesson-list]").forEach(function (box) {
      box.classList.add("lesson-list");
      box.innerHTML = LESSONS.map(lessonItem).join("");
    });
  }

  function init() { buildTopbar(); buildPager(); buildLists(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
