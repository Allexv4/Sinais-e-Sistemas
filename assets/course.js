/* =========================================================
   Sinais e Sistemas — componentes interativos comuns
   Carregar (com defer, nesta ordem):
     katex/katex.min.js, katex/contrib/auto-render.min.js, course.js
   Componentes:
     .ex.mcq    múltipla escolha      (botões em .opts; o certo tem data-correct;
                                       cada botão tem data-fb com a explicação)
     .ex.num    resposta numérica     (data-answer="2*pi/7" ou "-5.5j";
                                       data-tol (padrão 0.01); data-right, data-wrong;
                                       data-traps='[["21","mensagem"],...]')
     .steps     conta passo a passo   (<ol><li>…</li></ol>; botões criados pelo script)
     .score     placar de acertos de primeira (criado automaticamente)
     .timer     cronômetro regressivo (data-minutes="50"); o tempo restante
                também aparece no placar fixo no rodapé da tela
   ========================================================= */
(function () {
  "use strict";

  /* ---------- matemática (KaTeX) ---------- */
  var MATH_OPTS = {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "\\[", right: "\\]", display: true },
      { left: "\\(", right: "\\)", display: false },
      { left: "$", right: "$", display: false }
    ],
    throwOnError: false,
    macros: { "\\sen": "\\operatorname{sen}" }
  };
  function renderMath(el) {
    if (window.renderMathInElement) window.renderMathInElement(el, MATH_OPTS);
  }
  window.SSrenderMath = renderMath;

  /* ---------- números complexos mínimos ---------- */
  function C(re, im) { return { re: re, im: im || 0 }; }
  function add(a, b) { return C(a.re + b.re, a.im + b.im); }
  function sub(a, b) { return C(a.re - b.re, a.im - b.im); }
  function mul(a, b) { return C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); }
  function div(a, b) {
    var d = b.re * b.re + b.im * b.im;
    if (d === 0) throw new Error("divisão por zero");
    return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  }
  function pow(a, b) {
    if (b.im !== 0) throw new Error("expoente complexo");
    var n = b.re;
    if (a.im === 0 && (a.re >= 0 || Number.isInteger(n))) return C(Math.pow(a.re, n));
    if (!Number.isInteger(n)) throw new Error("potência não inteira de complexo");
    var r = C(1), base = a, k = Math.abs(n);
    for (var i = 0; i < k; i++) r = mul(r, base);
    return n < 0 ? div(C(1), r) : r;
  }
  function absC(a) { return Math.hypot(a.re, a.im); }

  /* ---------- leitor de expressões: 2pi/7, -j5.5, 2,5-3,44j, sqrt(2)/2 ---------- */
  function tokenize(s) {
    s = s.toLowerCase()
      .replace(/\s+/g, "")
      .replace(/,/g, ".")
      .replace(/[−–]/g, "-")
      .replace(/[×·]/g, "*")
      .replace(/÷/g, "/")
      .replace(/π/g, "pi")
      .replace(/√/g, "sqrt");
    var out = [], i = 0, m;
    while (i < s.length) {
      var rest = s.slice(i);
      if ((m = rest.match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/))) { out.push({ t: "n", v: parseFloat(m[0]) }); i += m[0].length; continue; }
      if (rest.startsWith("sqrt")) { out.push({ t: "f", v: "sqrt" }); i += 4; continue; }
      if (rest.startsWith("pi")) { out.push({ t: "n", v: Math.PI }); i += 2; continue; }
      if (rest[0] === "j" || rest[0] === "i") { out.push({ t: "j" }); i += 1; continue; }
      if ("+-*/^()".indexOf(rest[0]) >= 0) { out.push({ t: rest[0] }); i += 1; continue; }
      throw new Error("símbolo não reconhecido: " + rest[0]);
    }
    return out;
  }
  function parse(str) {
    var tk = tokenize(str), p = 0;
    function peek() { return tk[p]; }
    function startsFactor(t) { return t && (t.t === "n" || t.t === "j" || t.t === "(" || t.t === "f"); }
    function expr() {
      var v = term();
      while (peek() && (peek().t === "+" || peek().t === "-")) {
        var op = tk[p++].t, r = term();
        v = op === "+" ? add(v, r) : sub(v, r);
      }
      return v;
    }
    function term() {
      var v = implicit();
      while (peek() && (peek().t === "*" || peek().t === "/")) {
        var op = tk[p++].t, r = implicit();
        v = op === "*" ? mul(v, r) : div(v, r);
      }
      return v;
    }
    /* multiplicação implícita (2pi, j5.5, 3(…)) tem prioridade sobre / : 1/2pi = 1/(2π) */
    function implicit() {
      var v = unary();
      while (startsFactor(peek())) v = mul(v, power());
      return v;
    }
    function unary() {
      var t = peek();
      if (t && t.t === "-") { p++; return mul(C(-1), unary()); }
      if (t && t.t === "+") { p++; return unary(); }
      return power();
    }
    function power() {
      var b = atom();
      if (peek() && peek().t === "^") { p++; return pow(b, unary()); }
      return b;
    }
    function atom() {
      var t = tk[p++];
      if (!t) throw new Error("expressão incompleta");
      if (t.t === "n") return C(t.v);
      if (t.t === "j") return C(0, 1);
      if (t.t === "(") { var v = expr(); if (!tk[p] || tk[p].t !== ")") throw new Error("falta fechar parêntese"); p++; return v; }
      if (t.t === "f") {
        var a = atom();
        if (a.im !== 0 || a.re < 0) throw new Error("raiz só de real ≥ 0");
        return C(Math.sqrt(a.re));
      }
      throw new Error("expressão inválida");
    }
    var v = expr();
    if (p < tk.length) throw new Error("sobrou algo no fim da expressão");
    return v;
  }
  window.SSparse = parse;

  function fmtNum(x) {
    var r = Math.round(x * 1000) / 1000;
    return (Object.is(r, -0) ? 0 : r).toString().replace(".", ",").replace("-", "−");
  }
  function fmtC(z) {
    var re = Math.abs(z.re) < 5e-4 ? 0 : z.re, im = Math.abs(z.im) < 5e-4 ? 0 : z.im;
    if (im === 0) return fmtNum(re);
    var ims = Math.abs(Math.abs(im) - 1) < 5e-4 ? "j" : "j" + fmtNum(Math.abs(im));
    if (re === 0) return (im < 0 ? "−" : "") + ims;
    return fmtNum(re) + (im < 0 ? " − " : " + ") + ims;
  }
  window.SSfmt = fmtC;

  /* ---------- placar ---------- */
  var scoreEl = null, total = 0, firstTry = 0, done = 0, timerText = "";
  function updateScore() {
    if (!scoreEl) return;
    scoreEl.textContent = (timerText ? timerText + "  ·  " : "") +
      "Acertos de primeira: " + firstTry + " de " + total +
      (done < total ? "  ·  faltam " + (total - done) : "  ·  concluído");
  }
  function solved(tries) {
    done++;
    if (tries === 0) firstTry++;
    updateScore();
  }

  function setFb(fb, html, ok) {
    fb.innerHTML = html || "";
    fb.className = "fb " + (ok ? "right" : "wrong");
    renderMath(fb);
  }

  /* ---------- múltipla escolha ---------- */
  function initMcq(box) {
    var tries = 0, finished = false, fb = box.querySelector(".fb");
    if (!fb) { fb = document.createElement("p"); fb.className = "fb"; box.appendChild(fb); }
    fb.setAttribute("aria-live", "polite");
    box.querySelectorAll(".opts button").forEach(function (btn) {
      btn.type = "button";
      btn.addEventListener("click", function () {
        if (finished || btn.disabled) return;
        if (btn.hasAttribute("data-correct")) {
          finished = true;
          btn.classList.add("right");
          box.querySelectorAll(".opts button").forEach(function (b) { b.disabled = true; });
          setFb(fb, "<strong>Certo.</strong> " + (btn.getAttribute("data-fb") || ""), true);
          solved(tries);
        } else {
          tries++;
          btn.classList.add("wrong");
          btn.disabled = true;
          setFb(fb, "<strong>Ainda não.</strong> " + (btn.getAttribute("data-fb") || "Tente outra opção."), false);
        }
      });
    });
  }

  /* ---------- resposta numérica ---------- */
  function initNum(box) {
    var input = box.querySelector("input"), btn = box.querySelector("button");
    var fb = box.querySelector(".fb");
    if (!fb) { fb = document.createElement("p"); fb.className = "fb"; box.appendChild(fb); }
    fb.setAttribute("aria-live", "polite");
    var answer = parse(box.getAttribute("data-answer"));
    var tol = parseFloat(box.getAttribute("data-tol") || "0.01");
    var traps = [];
    try { traps = JSON.parse(box.getAttribute("data-traps") || "[]"); } catch (e) { traps = []; }
    var tries = 0, finished = false;
    if (btn) btn.type = "button";
    function check() {
      if (finished) return;
      var raw = input.value.trim();
      if (!raw) { setFb(fb, "Digite uma resposta primeiro.", false); return; }
      var z;
      try { z = parse(raw); } catch (e) {
        setFb(fb, "Não entendi “" + raw + "” (" + e.message + "). Exemplos aceitos: <code>7</code>, <code>2pi/7</code>, <code>-5,5j</code>, <code>2.5-3.44j</code>.", false);
        return;
      }
      var err = absC(sub(z, answer)), scale = Math.max(1, absC(answer));
      if (err <= tol * scale) {
        finished = true;
        input.classList.remove("wrong"); input.classList.add("right");
        input.readOnly = true; if (btn) btn.disabled = true;
        setFb(fb, "<strong>Certo.</strong> " + (box.getAttribute("data-right") || ""), true);
        solved(tries);
        return;
      }
      tries++;
      input.classList.add("wrong");
      var msg = box.getAttribute("data-wrong") || "Confira a conta.";
      for (var i = 0; i < traps.length; i++) {
        try {
          if (absC(sub(z, parse(String(traps[i][0])))) <= tol * Math.max(1, absC(z))) { msg = traps[i][1]; break; }
        } catch (e) { /* armadilha mal escrita: ignora */ }
      }
      var extra = tries >= 3 ? " <span class='muted'>(Resposta: " + fmtC(answer) + ". Refaça a conta até entender de onde ela vem.)</span>" : "";
      setFb(fb, "<strong>Ainda não</strong> (você digitou " + fmtC(z) + "). " + msg + extra, false);
    }
    if (btn) btn.addEventListener("click", check);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
    input.addEventListener("input", function () { input.classList.remove("wrong"); });
  }

  /* ---------- conta passo a passo ---------- */
  function initSteps(box) {
    var items = Array.prototype.slice.call(box.querySelectorAll("ol > li"));
    if (!items.length) return;
    var shown = 0;
    items.forEach(function (li) { li.classList.add("js-hidden"); });
    var ctr = document.createElement("div");
    ctr.className = "controls";
    var next = document.createElement("button");
    var all = document.createElement("button");
    next.type = all.type = "button";
    all.textContent = "Mostrar tudo";
    function refresh() {
      next.textContent = shown === 0 ? "Mostrar o 1º passo" : "Mostrar o próximo passo (" + (shown + 1) + " de " + items.length + ")";
      if (shown >= items.length) { next.disabled = true; all.disabled = true; next.textContent = "Todos os passos à mostra"; }
    }
    next.addEventListener("click", function () {
      if (shown < items.length) { items[shown].classList.remove("js-hidden"); shown++; refresh(); }
    });
    all.addEventListener("click", function () {
      items.forEach(function (li) { li.classList.remove("js-hidden"); }); shown = items.length; refresh();
    });
    ctr.appendChild(next); ctr.appendChild(all);
    box.appendChild(ctr);
    refresh();
  }

  /* ---------- cronômetro (simulado) ---------- */
  function initTimer(box) {
    var total = Math.round(parseFloat(box.getAttribute("data-minutes") || "50") * 60);
    var left = total, end = 0, id = null;
    box.innerHTML = '<span class="clock"></span>' +
      '<button type="button">Começar</button><button type="button">Zerar</button>' +
      '<span class="timer-msg"></span>';
    var clock = box.querySelector(".clock"), btns = box.querySelectorAll("button");
    var start = btns[0], reset = btns[1], msg = box.querySelector(".timer-msg");
    function mmss(s) {
      var m = Math.floor(s / 60), r = s % 60;
      return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
    }
    function draw() {
      clock.textContent = mmss(left);
      timerText = (id || left < total) ? "Tempo: " + mmss(left) : "";
      updateScore();
    }
    function stop() { clearInterval(id); id = null; }
    function tick() {     /* conta pelo relógio do sistema: não atrasa com a aba em segundo plano */
      left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (left === 0) {
        stop();
        start.disabled = true; start.textContent = "Começar";
        box.classList.add("over");
        msg.textContent = "Tempo esgotado. Termine a conta em andamento e passe para a correção.";
      }
      draw();
    }
    start.addEventListener("click", function () {
      if (id) { stop(); start.textContent = "Continuar"; draw(); return; }
      end = Date.now() + left * 1000;
      id = setInterval(tick, 250);
      start.textContent = "Pausar";
      draw();
    });
    reset.addEventListener("click", function () {
      stop(); left = total; start.disabled = false; start.textContent = "Começar";
      box.classList.remove("over"); msg.textContent = ""; draw();
    });
    draw();
  }

  /* ---------- inicialização ---------- */
  function init() {
    renderMath(document.body);
    var scored = document.querySelectorAll(".ex.mcq, .ex.num");
    total = scored.length;
    document.querySelectorAll(".ex.mcq").forEach(initMcq);
    document.querySelectorAll(".ex.num").forEach(initNum);
    document.querySelectorAll(".steps").forEach(initSteps);
    if (total) {
      scoreEl = document.createElement("div");
      scoreEl.className = "score";
      scoreEl.setAttribute("aria-live", "polite");
      document.querySelector("main").appendChild(scoreEl);
      updateScore();
    }
    document.querySelectorAll(".timer").forEach(initTimer);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
