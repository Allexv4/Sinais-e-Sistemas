/* =========================================================
   Sinais e Sistemas — gráficos de sinais (SVG, sem dependências)
   SSPlot.stack(figureEl, opts): painéis empilhados que compartilham o eixo t.
     opts = {
       x: [tmin, tmax], xlabel: "t (s)", xticks: [..], xtickFmt: fn,
       panels: [{ label: "2·sen(2πt)", fn: t => ..., y: [ymin, ymax], yticks: [..] }, ...],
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

  window.SSPlot = { stack: stack };
})();
