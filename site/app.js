/* GLI COMPASS — two charts: GLI-S/GLI-M and GLI-S vs TQQQ. */
(() => {
  "use strict";
  const D = window.GLI_DATA;
  if (!D) return;
  const $ = (id) => document.getElementById(id);
  const num = (v, d = 1) => (v == null || Number.isNaN(Number(v)) ? "—" : Number(v).toFixed(d));
  const signed = (v, d = 1) => (v == null ? "—" : `${v >= 0 ? "+" : ""}${Number(v).toFixed(d)}`);
  const COLORS = { s: "#e3b46a", m: "#55c7b2", blue: "#6aa7ef" };
  const RANGE_YEARS = { "1y": 1, "2y": 2, "3y": 3, "5y": 5, "8y": 8, "10y": 10 };
  let chart = null;
  let ndxChart = null;
  let quad = null;

  $("asOf").textContent = D.meta.as_of.replaceAll("-", ".");
  $("gliS").textContent = num(D.current.gli_s, 1);
  $("gliM").textContent = num(D.current.gli_m, 1);
  $("regime").textContent = D.current.regime;
  $("regime").className = `regime ${D.current.regime_en}`;
  $("oneM").textContent = signed(D.current.one_m, 1);
  $("threeM").textContent = signed(D.current.three_m, 1);

  const sVals = D.series.map((r) => r.s);
  const pctS = Math.round(sVals.filter((v) => v <= D.current.gli_s).length / sVals.length * 100);
  $("pctS").textContent = `${pctS}%`;

  function quadrantName(s, m) {
    if (s >= 50 && m >= 50) return "全面宽松";
    if (s >= 50) return "高位收缩";
    if (m >= 50) return "流动性复苏";
    return "低位收缩";
  }
  $("heroQuad").textContent = `${quadrantName(D.current.gli_s, D.current.gli_m)} · GLI-S ${num(D.current.gli_s, 1)} / GLI-M ${num(D.current.gli_m, 1)}；存量在 50 下方，边际也偏弱。`;

  function rangeStart(range) {
    if (range === "all") return D.series[0].d;
    const end = new Date(D.series[D.series.length - 1].d).getTime();
    const years = RANGE_YEARS[range] || 5;
    const cutoff = end - years * 365.25 * 86400000;
    return (D.series.find((r) => new Date(r.d).getTime() >= cutoff) || D.series[0]).d;
  }
  function rowsFor(range) {
    const start = rangeStart(range);
    return D.series.filter((r) => r.d >= start);
  }

  /* ---------------- GLI-S / GLI-M ---------------- */
  const zones = [
    [0, 30, "rgba(224,103,103,.10)"],
    [30, 45, "rgba(221,145,89,.075)"],
    [45, 55, "rgba(255,255,255,.018)"],
    [55, 70, "rgba(84,183,139,.07)"],
    [70, 100, "rgba(85,199,178,.085)"],
  ];
  const zonePlugin = {
    id: "gliZones",
    beforeDatasetsDraw(chart) {
      const y = chart.scales.y, area = chart.chartArea;
      if (!area) return;
      zones.forEach(([a, b, color]) => {
        const top = y.getPixelForValue(b), bottom = y.getPixelForValue(a);
        chart.ctx.fillStyle = color;
        chart.ctx.fillRect(area.left, top, area.right - area.left, bottom - top);
      });
    },
    afterDatasetsDraw(chart) {
      const y = chart.scales.y.getPixelForValue(50), area = chart.chartArea;
      if (!Number.isFinite(y)) return;
      chart.ctx.save();
      chart.ctx.setLineDash([5, 5]);
      chart.ctx.strokeStyle = "rgba(255,255,255,.28)";
      chart.ctx.lineWidth = 1;
      chart.ctx.beginPath(); chart.ctx.moveTo(area.left, y); chart.ctx.lineTo(area.right, y); chart.ctx.stroke();
      chart.ctx.restore();
    },
  };

  function drawChart(range) {
    const rows = rowsFor(range);
    const data = {
      labels: rows.map((r) => r.d),
      datasets: [
        { label: "GLI-S", data: rows.map((r) => r.s), borderColor: COLORS.s, backgroundColor: "transparent", borderWidth: 2, tension: .16, pointRadius: 0, pointHitRadius: 8 },
        { label: "GLI-M", data: rows.map((r) => r.m), borderColor: COLORS.m, backgroundColor: "transparent", borderWidth: 1.6, borderDash: [5, 4], tension: .16, pointRadius: 0, pointHitRadius: 8 },
      ],
    };
    const options = {
      responsive: true, maintainAspectRatio: false, animation: false,
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 10, right: 5, left: 0, bottom: 0 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "rgba(8,13,19,.97)", borderColor: "rgba(255,255,255,.12)", borderWidth: 1,
          padding: 10, displayColors: true, boxWidth: 8, boxHeight: 8,
          titleColor: "#e9eef5", bodyColor: "#a7b5c5",
          titleFont: { family: "Inter, sans-serif", size: 10, weight: "600" },
          bodyFont: { family: "Bahnschrift, sans-serif", size: 10 },
          callbacks: { label: (ctx) => `  ${ctx.dataset.label}  ${num(ctx.raw, 1)}` },
        },
      },
      scales: {
        x: { type: "category", grid: { display: false }, border: { display: false }, ticks: { color: "#687789", maxTicksLimit: 8, maxRotation: 0, autoSkip: true, font: { family: "Bahnschrift, sans-serif", size: 9 } } },
        y: { min: 0, max: 100, position: "right", grid: { color: "rgba(255,255,255,.05)", drawTicks: false }, border: { display: false }, ticks: { color: "#687789", padding: 8, stepSize: 20, font: { family: "Bahnschrift, sans-serif", size: 9 } } },
      },
    };
    if (!chart) chart = new Chart($("gliChart"), { type: "line", data, options, plugins: [zonePlugin] });
    else { chart.data = data; chart.update("none"); }
    $("chartFoot").textContent = `${rows[0].d} → ${rows[rows.length - 1].d} · ${rows.length} 个交易日`;
  }

  /* ---------------- GLI-S vs TQQQ ---------------- */
  function zs(vals) {
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) || 1;
    return vals.map((v) => (v - mean) / sd);
  }
  function pearson(a, b) {
    const n = Math.min(a.length, b.length);
    const x = a.slice(-n), y = b.slice(-n);
    const mx = x.reduce((s, v) => s + v, 0) / n;
    const my = y.reduce((s, v) => s + v, 0) / n;
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
      num += (x[i] - mx) * (y[i] - my);
      dx += (x[i] - mx) ** 2;
      dy += (y[i] - my) ** 2;
    }
    return dx && dy ? num / Math.sqrt(dx * dy) : null;
  }
  function monthlyCorr(rows) {
    const buckets = new Map();
    rows.forEach((r) => buckets.set(r.d.slice(0, 7), r));
    const vals = [...buckets.values()];
    const a = [], b = [];
    for (let i = 1; i < vals.length; i++) {
      a.push(vals[i].s - vals[i - 1].s);
      b.push(vals[i].n / vals[i - 1].n - 1);
    }
    return a.length > 3 ? pearson(a, b) : null;
  }

  function drawNdxCharts(range = "all") {
    const rows = rowsFor(range).filter((r) => r.s != null && r.n != null);
    const zS = zs(rows.map((r) => r.s));
    const zN = zs(rows.map((r) => Math.log(r.n)));
    const data = {
      labels: rows.map((r) => r.d),
      datasets: [
        { label: "GLI-S", data: zS, borderColor: COLORS.s, backgroundColor: "transparent", borderWidth: 1.9, tension: .16, pointRadius: 0, pointHitRadius: 8 },
        { label: "TQQQ", data: zN, borderColor: COLORS.blue, backgroundColor: "transparent", borderWidth: 1.6, tension: .16, pointRadius: 0, pointHitRadius: 8 },
      ],
    };
    const options = {
      responsive: true, maintainAspectRatio: false, animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "rgba(8,13,19,.97)", borderColor: "rgba(255,255,255,.12)", borderWidth: 1,
          padding: 9, displayColors: true, boxWidth: 7, boxHeight: 7,
          titleColor: "#e9eef5", bodyColor: "#a7b5c5",
          callbacks: {
            label: (ctx) => {
              const row = rows[ctx.dataIndex];
              const raw = ctx.datasetIndex === 0 ? `GLI-S ${num(row.s, 1)}` : `TQQQ ${num(row.n, 2)}`;
              return `  ${ctx.dataset.label}  Z ${num(ctx.raw, 2)}  ·  ${raw}`;
            },
          },
        },
      },
      scales: {
        x: { type: "category", grid: { display: false }, border: { display: false }, ticks: { color: "#687789", maxTicksLimit: 7, maxRotation: 0, autoSkip: true, font: { family: "Bahnschrift, sans-serif", size: 8 } } },
        y: { position: "right", suggestedMin: -3, suggestedMax: 3, grid: { color: "rgba(255,255,255,.05)", drawTicks: false }, border: { display: false }, ticks: { color: "#687789", maxTicksLimit: 5, font: { family: "Bahnschrift, sans-serif", size: 8 } } },
      },
    };
    if (!ndxChart) ndxChart = new Chart($("ndxChart"), { type: "line", data, options });
    else { ndxChart.data = data; ndxChart.update("none"); }

    const dayA = [], dayB = [];
    for (let i = 1; i < rows.length; i++) { dayA.push(rows[i].s - rows[i - 1].s); dayB.push(Math.log(rows[i].n / rows[i - 1].n)); }
    const daily = pearson(dayA, dayB);
    const monthly = monthlyCorr(rows);
    const corrRows = rows.filter((r) => r.rc != null);
    const corr60 = corrRows.length ? corrRows[corrRows.length - 1].rc : null;
    $("ndxDaily").textContent = num(daily, 2);
    $("ndxMonthly").textContent = num(monthly, 2);
    $("ndx60").textContent = num(corr60, 2);
    $("ndxFoot").textContent = `${rows[0].d} → ${rows[rows.length - 1].d} · Z-Score 标准化 · 日相关 ${num(daily, 2)} · 月相关 ${num(monthly, 2)}`;
  }

  /* ---------------- quadrant ---------------- */
  function drawQuadrant() {
    const rows = D.quadrant || [];
    if (!rows.length) return;
    const qPlugin = {
      id: "quadZones",
      beforeDatasetsDraw(chart) {
        const x = chart.scales.x, y = chart.scales.y, a = chart.chartArea;
        if (!a) return;
        const mx = x.getPixelForValue(50), my = y.getPixelForValue(50);
        chart.ctx.fillStyle = "rgba(224,103,103,.055)"; chart.ctx.fillRect(a.left, a.top, mx - a.left, my - a.top);
        chart.ctx.fillStyle = "rgba(84,183,139,.06)"; chart.ctx.fillRect(mx, a.top, a.right - mx, my - a.top);
        chart.ctx.fillStyle = "rgba(224,103,103,.075)"; chart.ctx.fillRect(a.left, my, mx - a.left, a.bottom - my);
        chart.ctx.fillStyle = "rgba(106,167,239,.055)"; chart.ctx.fillRect(mx, my, a.right - mx, a.bottom - my);
        chart.ctx.save();
        chart.ctx.setLineDash([5, 5]);
        chart.ctx.strokeStyle = "rgba(255,255,255,.2)";
        chart.ctx.beginPath(); chart.ctx.moveTo(mx, a.top); chart.ctx.lineTo(mx, a.bottom); chart.ctx.stroke();
        chart.ctx.beginPath(); chart.ctx.moveTo(a.left, my); chart.ctx.lineTo(a.right, my); chart.ctx.stroke();
        chart.ctx.restore();
      },
    };
    quad = new Chart($("quadChart"), {
      type: "scatter",
      data: {
        datasets: [
          { label: "近2年轨迹", data: rows.map((r) => ({ x: r.x, y: r.y })), backgroundColor: "rgba(227,180,106,.18)", borderColor: "rgba(227,180,106,.32)", borderWidth: 1, pointRadius: 1.6, pointHoverRadius: 4 },
          { label: "当前", data: [{ x: D.current.gli_s, y: D.current.gli_m }], backgroundColor: "#f2f6fb", borderColor: "#080d13", borderWidth: 2, pointRadius: 7, pointHoverRadius: 9 },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "rgba(8,13,19,.97)", borderColor: "rgba(255,255,255,.12)", borderWidth: 1,
            titleColor: "#e9eef5", bodyColor: "#a7b5c5", displayColors: false,
            callbacks: { label: (ctx) => `  GLI-S ${num(ctx.raw.x, 1)} · GLI-M ${num(ctx.raw.y, 1)}` },
          },
        },
        scales: {
          x: { min: 0, max: 100, grid: { color: "rgba(255,255,255,.05)" }, border: { display: false }, title: { display: true, text: "GLI-S 存量", color: "#687789", font: { size: 9 } }, ticks: { color: "#687789", stepSize: 20, font: { family: "Bahnschrift, sans-serif", size: 9 } } },
          y: { min: 0, max: 100, position: "right", grid: { color: "rgba(255,255,255,.05)" }, border: { display: false }, title: { display: true, text: "GLI-M 边际", color: "#687789", font: { size: 9 } }, ticks: { color: "#687789", stepSize: 20, font: { family: "Bahnschrift, sans-serif", size: 9 } } },
        },
      },
      plugins: [qPlugin],
    });
    $("quadTitle").textContent = quadrantName(D.current.gli_s, D.current.gli_m);
    $("quadBody").textContent = `GLI-S 处于历史 ${pctS}% 分位，GLI-M ${D.current.gli_m >= 50 ? "高于" : "低于"} 50。四象限只描述状态，不构成择时信号。`;
    $("quadS").textContent = num(D.current.gli_s, 1);
    $("quadM").textContent = num(D.current.gli_m, 1);
    $("quad1M").textContent = signed(D.current.one_m, 1);
    $("quad3M").textContent = signed(D.current.three_m, 1);
    $("quadFoot").textContent = `${rows[0].d} → ${rows[rows.length - 1].d} · 当前 ${D.meta.as_of}`;
  }

  /* ---------------- method ---------------- */
  function renderMethod() {
    $("sourceList").innerHTML = D.meta.sources.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.label} ↗</a>`).join("");
    $("noteList").innerHTML = D.meta.notes.map((n) => `<div>${n}</div>`).join("");
    $("audit").textContent = `数据日 ${D.meta.as_of} · 页面生成 ${D.meta.generated_at} · ${D.meta.observations} 个共同交易日 · ${D.meta.source_note}`;
  }

  function boot() {
    drawChart("all");
    drawNdxCharts("all");
    drawQuadrant();
    renderMethod();

    document.querySelectorAll("#rangeTabs button").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#rangeTabs button").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        drawChart(btn.dataset.range);
      });
    });
    document.querySelectorAll("#ndxRangeTabs button").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#ndxRangeTabs button").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        drawNdxCharts(btn.dataset.range);
      });
    });

    function bindWheel(canvasId, tabsId) {
      const canvas = document.getElementById(canvasId);
      if (!canvas) return;
      canvas.addEventListener("wheel", (e) => {
        const tabs = [...document.querySelectorAll(`#${tabsId} button`)];
        const active = tabs.findIndex((b) => b.classList.contains("is-active"));
        if (active < 0) return;
        e.preventDefault();
        const next = Math.max(0, Math.min(tabs.length - 1, active + (e.deltaY > 0 ? 1 : -1)));
        if (next !== active) tabs[next].click();
      }, { passive: false });
    }
    bindWheel("gliChart", "rangeTabs");
    bindWheel("ndxChart", "ndxRangeTabs");

    const links = [...document.querySelectorAll(".page-nav a")];
    const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${e.target.id}`));
      });
    }, { rootMargin: "-20% 0px -65% 0px" });
    sections.forEach((s) => io.observe(s));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
