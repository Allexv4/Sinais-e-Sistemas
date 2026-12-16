/* =========================================================
   Sinais e Sistemas — gráficos de sinais (SVG, sem dependências)
   SSPlot.stack(figureEl, opts): painéis empilhados que compartilham o eixo t.
     opts = {
       x: [tmin, tmax], xlabel: "t (s)", xticks: [..], xtickFmt: fn,
       panels: [{ label: "2·sen(2πt)", fn: t => ..., y: [ymin, ymax], yticks: [..],
                  fill: true }, ...],                // fill: pinta a área (acima do eixo +, abaixo −)
       refs:   [{ x: 1, label: "T = 1 s" }, ...],        // linhas tracejadas de referência
       table:  [0, 0.25, 0.5, ...]                         // valores de t para a tabela (opcional)
     }
   Uma série por painel (sem legenda: o título do painel diz o que é).
   Passe o mouse (ou o dedo) para ver os valores no mesmo instante t em todos os painéis.
   ========================================================= */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function fmt(v) {
    var r = Math.round(v * 100) / 100;
    if (Object.is(r, -0)) r = 0;
    return r.toString().replace(".", ",").replace("-", "−");
  }
  function fmt3(v) {
    var r = Math.round(v * 1000) / 1000;
    if (Object.is(r, -0)) r = 0;
    return r.toString().replace(".", ",").replace("-", "−");
  }

  function stack(fig, o) {
    var W = 640, L = 44, R = 70, PH = 78, GAP = 34, TOP = 22, BOTTOM = 38;
    var n = o.panels.length;
    var H = TOP + n * PH + (n - 1) * GAP + BOTTOM;
    var x0 = o.x[0], x1 = o.x[1];
    var sx = function (t) { return L + (t - x0) / (x1 - x0) * (W - L - R); };
    var tf = o.xtickFmt || fmt;

    var readout = document.createElement("div");
    readout.className = "readout";
    readout.textContent = "Passe o mouse sobre o gráfico para ler os valores no mesmo instante t.";
    fig.insertBefore(readout, fig.firstChild);

    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img",
      "aria-label": o.aria || "Gráfico de sinais em função do tempo" });
    fig.insertBefore(svg, readout.nextSibling);

    var style = "font-family: var(--sans); font-size: 12px;";
    var panelsGeo = [];

    o.panels.forEach(function (p, i) {
      var top = TOP + i * (PH + GAP), bot = top + PH;
      var y0 = p.y[0], y1 = p.y[1];
      var sy = function (v) { return bot - (v - y0) / (y1 - y0) * PH; };
      panelsGeo.push({ top: top, bot: bot, sy: sy, p: p });

      // título do painel
      var title = el("text", { x: L, y: top - 8, style: style + "font-size:13px; fill: var(--ink);" }, svg);
      title.textContent = p.label;

      // grade horizontal (fina, discreta)
      (p.yticks || [y0, 0, y1]).forEach(function (v) {
        el("line", { x1: L, x2: W - R, y1: sy(v), y2: sy(v),
          style: "stroke: var(--rule); stroke-width: 1;" }, svg);
        var tx = el("text", { x: L - 6, y: sy(v) + 4, "text-anchor": "end",
          style: style + "fill: var(--ink-2);" }, svg);
        tx.textContent = fmt(v);
      });

      // área entre a curva e o eixo (opcional): acima de 0 em azul, abaixo em vermelho-tinta
      if (p.fill) {
        var zero = sy(Math.max(y0, Math.min(y1, 0)));
        [1, -1].forEach(function (sign) {
          var dd = "M" + sx(x0).toFixed(2) + " " + zero.toFixed(2), M = 600;
          for (var q = 0; q <= M; q++) {
            var tq = x0 + (x1 - x0) * q / M, vq = p.fn(tq);
            vq = sign > 0 ? Math.max(vq, 0) : Math.min(vq, 0);
            dd += "L" + sx(tq).toFixed(2) + " " + sy(vq).toFixed(2);
          }
          dd += "L" + sx(x1).toFixed(2) + " " + zero.toFixed(2) + "Z";
          el("path", { d: dd, style: "fill: " + (sign > 0 ? "var(--series-1)" : "var(--accent)") + "; fill-opacity: .16; stroke: none;" }, svg);
        });
      }

      // curva (2px)
      var d = "", N = 800;
      for (var k = 0; k <= N; k++) {
        var t = x0 + (x1 - x0) * k / N, v = p.fn(t);
        d += (k ? "L" : "M") + sx(t).toFixed(2) + " " + sy(v).toFixed(2);
      }
      el("path", { d: d, fill: "none",
        style: "stroke: var(--series-1); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round;" }, svg);
    });

    // eixo t (embaixo)
    var lastBot = panelsGeo[n - 1].bot;
    (o.xticks || [x0, x1]).forEach(function (t) {
      el("line", { x1: sx(t), x2: sx(t), y1: lastBot, y2: lastBot + 5, style: "stroke: var(--ink-2); stroke-width: 1;" }, svg);
      var tx = el("text", { x: sx(t), y: lastBot + 18, "text-anchor": "middle", style: style + "fill: var(--ink-2);" }, svg);
      tx.textContent = tf(t);
    });
    var xl = el("text", { x: W - R + 8, y: lastBot + 18, style: style + "fill: var(--ink-2);" }, svg);
    xl.textContent = o.xlabel || "t";

    // linhas de referência (tracejadas, cor secundária, altura toda)
    (o.refs || []).forEach(function (r) {
      el("line", { x1: sx(r.x), x2: sx(r.x), y1: TOP - 4, y2: lastBot,
        style: "stroke: var(--ink-2); stroke-width: 1.5; stroke-dasharray: 6 4;" }, svg);
      var lb = el("text", { x: sx(r.x) + 4, y: TOP - 8, style: style + "fill: var(--ink-2);" }, svg);
      lb.textContent = r.label;
    });

    // mira (crosshair) + pontos
    var cross = el("line", { y1: TOP - 4, y2: lastBot, visibility: "hidden",
      style: "stroke: var(--ink); stroke-width: 1;" }, svg);
    var dots = panelsGeo.map(function () {
      return el("circle", { r: 4.5, visibility: "hidden",
        style: "fill: var(--series-1); stroke: var(--paper); stroke-width: 2;" }, svg);
    });
    var hit = el("rect", { x: L, y: 0, width: W - L - R, height: H - BOTTOM + 10,
      fill: "transparent", style: "cursor: crosshair; touch-action: pan-y;" }, svg);

    function show(evt) {
      var pt = svg.createSVGPoint();
      pt.x = evt.clientX; pt.y = evt.clientY;
      var loc = pt.matrixTransform(svg.getScreenCTM().inverse());
      var t = x0 + (loc.x - L) / (W - L - R) * (x1 - x0);
      t = Math.max(x0, Math.min(x1, t));
      var X = sx(t);
      cross.setAttribute("x1", X); cross.setAttribute("x2", X);
      cross.setAttribute("visibility", "visible");
      var parts = ["t = " + fmt(t) + " s"];
      panelsGeo.forEach(function (g, i) {
        var v = g.p.fn(t);
        dots[i].setAttribute("cx", X); dots[i].setAttribute("cy", g.sy(v));
        dots[i].setAttribute("visibility", "visible");
        parts.push(g.p.label + " = " + fmt(v));
      });
      readout.textContent = parts.join("   ·   ");
    }
    function hide() {
      cross.setAttribute("visibility", "hidden");
      dots.forEach(function (d) { d.setAttribute("visibility", "hidden"); });
    }
    hit.addEventListener("pointermove", show);
    hit.addEventListener("pointerdown", show);
    hit.addEventListener("pointerleave", hide);

    // tabela (alternativa em texto ao gráfico)
    if (o.table && o.table.length) {
      var det = document.createElement("details");
      det.className = "recall";
      var sm = document.createElement("summary");
      sm.textContent = o.tableTitle || "Ver os valores em tabela";
      det.appendChild(sm);
      var tb = document.createElement("table");
      var head = "<thead><tr><th>t (s)</th>" + o.panels.map(function (p) { return "<th>" + p.label + "</th>"; }).join("") + "</tr></thead>";
      var body = "<tbody>" + o.table.map(function (t) {
        return "<tr><td>" + tf(t) + "</td>" + o.panels.map(function (p) { return "<td>" + fmt(p.fn(t)) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody>";
      tb.innerHTML = head + body;
      det.appendChild(tb);
      fig.appendChild(det);
    }
  }

  /* ---------------------------------------------------------
     SSPlot.plane(figureEl, opts): plano complexo (Re na horizontal, Im na vertical).
       opts = {
         range: 4,                         // eixos de −range a +range (pode ser 1.4)
         ticks: [-1, 0, 1],                // marcas da grade (padrão: inteiros dentro do range)
         tickLabels: false,                // esconde os números das marcas (quando os pontos já têm rótulo)
         unitCircle: false,                // desenha o círculo de raio 1 (útil para W)
         points: [{ re, im, label, dx, dy, anchor, muted, vector }],
         links:  [{ from: 0, to: 1 }],     // tracejado entre dois pontos (ex.: z e z*)
         arcs:   [{ r: 0.4, from: 0, to: -72, label: "72°" }],  // arco de ângulo, em graus
         aria: "descrição"
       }
     Rótulos ficam direto ao lado de cada ponto; passar o mouse mostra o valor.
     --------------------------------------------------------- */
  function plane(fig, o) {
    var R = o.range || 4, S = 380, M = 36;
    var s = (S - 2 * M) / (2 * R);
    var X = function (re) { return M + (re + R) * s; };
    var Y = function (im) { return S - M - (im + R) * s; };
    var svg = el("svg", { viewBox: "0 0 " + S + " " + S, role: "img", style: "max-width: 24rem; margin: 0 auto;",
      "aria-label": o.aria || "Plano complexo" });
    fig.insertBefore(svg, fig.firstChild);
    var txt = "font-family: var(--sans); font-size: 12px; fill: var(--ink-2);";

    var ticks = o.ticks;
    if (!ticks) { ticks = []; for (var t = -Math.floor(R); t <= Math.floor(R); t++) ticks.push(t); }
    ticks.forEach(function (k) {             // grade fina
      el("line", { x1: X(k), x2: X(k), y1: Y(-R), y2: Y(R), style: "stroke: var(--rule); stroke-width: 1;" }, svg);
      el("line", { x1: X(-R), x2: X(R), y1: Y(k), y2: Y(k), style: "stroke: var(--rule); stroke-width: 1;" }, svg);
      if (k !== 0 && o.tickLabels !== false) {
        el("text", { x: X(k), y: Y(0) + 15, "text-anchor": "middle", style: txt }, svg).textContent = fmt(k);
        el("text", { x: X(0) - 6, y: Y(k) + 4, "text-anchor": "end", style: txt }, svg).textContent = fmt(k) + "j";
      }
    });
    el("line", { x1: X(-R), x2: X(R), y1: Y(0), y2: Y(0), style: "stroke: var(--ink-2); stroke-width: 1.2;" }, svg);
    el("line", { x1: X(0), x2: X(0), y1: Y(-R), y2: Y(R), style: "stroke: var(--ink-2); stroke-width: 1.2;" }, svg);
    // nomes dos eixos fora da grade, para não cobrir pontos perto das pontas
    el("text", { x: X(R) + 5, y: Y(0) + 4, style: txt + "font-weight:600;" }, svg).textContent = "Re";
    el("text", { x: X(R) + 5, y: Y(0) + 17, style: txt + "font-size:10px;" }, svg).textContent = "(real)";
    el("text", { x: X(0), y: Y(R) - 10, "text-anchor": "middle", style: txt + "font-weight:600;" }, svg).textContent = "Im (imaginária)";

    if (o.unitCircle) {
      el("circle", { cx: X(0), cy: Y(0), r: s, fill: "none", style: "stroke: var(--ink-2); stroke-width: 1.5;" }, svg);
    }
    (o.arcs || []).forEach(function (a) {       // arco do ângulo (graus; negativo = sentido horário)
      var rad = Math.PI / 180, r = a.r || 0.4;
      var p0 = [X(r * Math.cos(a.from * rad)), Y(r * Math.sin(a.from * rad))];
      var p1 = [X(r * Math.cos(a.to * rad)), Y(r * Math.sin(a.to * rad))];
      var large = Math.abs(a.to - a.from) > 180 ? 1 : 0, sweep = a.to < a.from ? 1 : 0;
      el("path", { d: "M" + p0.join(" ") + " A" + r * s + " " + r * s + " 0 " + large + " " + sweep + " " + p1.join(" "),
        fill: "none", style: "stroke: var(--accent); stroke-width: 1.5;" }, svg);
      if (a.label) {
        var mid = (a.from + a.to) / 2 * rad, rl = r + (a.labelGap || 0.18);
        el("text", { x: X(rl * Math.cos(mid)), y: Y(rl * Math.sin(mid)) + 4, "text-anchor": "middle",
          style: "font-family: var(--sans); font-size: 12px; fill: var(--accent);" }, svg).textContent = a.label;
      }
    });
    var pts = o.points || [];
    (o.links || []).forEach(function (l) {
      var a = pts[l.from], b = pts[l.to];
      el("line", { x1: X(a.re), y1: Y(a.im), x2: X(b.re), y2: Y(b.im),
        style: "stroke: var(--ink-2); stroke-width: 1.5; stroke-dasharray: 6 4;" }, svg);
    });
    pts.forEach(function (p) {
      var color = p.muted ? "var(--ink-2)" : "var(--series-1)";
      if (p.vector) el("line", { x1: X(0), y1: Y(0), x2: X(p.re), y2: Y(p.im),
        style: "stroke: " + color + "; stroke-width: 2; stroke-linecap: round;" }, svg);
      var g = el("g", {}, svg);
      el("title", {}, g).textContent = (p.label ? p.label + ": " : "") + "parte real " + fmt3(p.re) + ", parte imaginária " + fmt3(p.im);
      el("circle", { cx: X(p.re), cy: Y(p.im), r: 9, fill: "transparent" }, g);   // área de toque maior
      el("circle", { cx: X(p.re), cy: Y(p.im), r: 5, style: "fill: " + color + "; stroke: var(--paper); stroke-width: 2;" }, g);
      if (p.label) {
        el("text", { x: X(p.re) + (p.dx == null ? 9 : p.dx), y: Y(p.im) + (p.dy == null ? -9 : p.dy),
          "text-anchor": p.anchor || "start",
          style: "font-family: var(--sans); font-size: 13px; fill: var(--ink);" }, svg).textContent = p.label;
      }
    });
  }

  window.SSPlot = { stack: stack, plane: plane };
})();
