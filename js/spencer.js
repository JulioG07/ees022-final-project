/* ==========================================================
   spencer.js — Spencer's tab
   Uses co2Kg() and TREES from spencer-data.js (load that first).
   1) Diagram: click a step to see what happens there
   2) Chart 1: "A few big trees hold most of the carbon"
   3) Interactive 1: "How much CO2 is in this tree?" calculator
   4) Chart 2: "Double the width, about 5.6 times the carbon"
   5) Interactive 3: Explore our 87 trees (scatter plot)
   6) Interactive 2: Cut one or plant many?
   ========================================================== */

/* ---------- Small helpers ---------- */

// Adds commas: 1463 → "1,463"
function fmt(n, decimals = 0) {
  return n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

// The CO2 in one 10 cm sapling, our "unit" for comparisons (47 kg)
const SAPLING_KG = co2Kg(10);

// Every tree, with diameter and CO2 worked out once
const trees = TREES.map((t) => ({
  ...t,
  diameter: t.value / Math.PI,
  co2: co2Kg(t.value, { circumference: true }),
}));
const totalCo2 = trees.reduce((sum, t) => sum + t.co2, 0);

// Makes an SVG element with attributes
const SVG_NS = "http://www.w3.org/2000/svg";
function svgEl(tag, attrs = {}, parent) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (parent) parent.appendChild(el);
  return el;
}

// Turns a value into a position on screen (a straight-line scale)
function scale(d0, d1, r0, r1) {
  return (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
}

// One tooltip box per chart
function makeTip(wrap) {
  const tip = document.createElement("div");
  tip.className = "chart-tip";
  tip.setAttribute("aria-hidden", "true");
  wrap.appendChild(tip);
  return {
    show(html, x, y) {
      tip.innerHTML = html;
      // Keep the box inside the chart on narrow screens
      const half = tip.offsetWidth / 2;
      const left = Math.max(half, Math.min(wrap.clientWidth - half, x));
      tip.style.left = left + "px";
      tip.style.top = y + "px";
      tip.classList.add("show");
    },
    hide() { tip.classList.remove("show"); },
  };
}

// Draws the gray grid, the axes, and their labels for an SVG chart
function drawAxes(svg, x, y, opts) {
  const grid = svgEl("g", { class: "grid" }, svg);
  const axis = svgEl("g", { class: "axis" }, svg);
  opts.yTicks.forEach((v) => {
    if (v > 0) svgEl("line", { x1: opts.left, x2: opts.right, y1: y(v), y2: y(v) }, grid);
    const t = svgEl("text", { x: opts.left - 8, y: y(v) + 4, "text-anchor": "end" }, axis);
    t.textContent = fmt(v);
  });
  opts.xTicks.forEach((v) => {
    const t = svgEl("text", { x: x(v), y: opts.bottom + 18, "text-anchor": "middle" }, axis);
    t.textContent = v;
  });
  svgEl("line", { class: "baseline", x1: opts.left, x2: opts.right, y1: opts.bottom, y2: opts.bottom }, svg);
  const xt = svgEl("text", { class: "axis-title", x: (opts.left + opts.right) / 2, y: opts.bottom + 38, "text-anchor": "middle" }, svg);
  xt.textContent = "Trunk diameter (cm)";
  const yt = svgEl("text", { class: "axis-title", x: 0, y: opts.top - 20, "text-anchor": "start" }, svg);
  yt.textContent = "CO₂ stored (kg)";
}

// Chart size based on how wide the screen is
function chartBox(wrap, ratio, minH, maxH) {
  const width = Math.max(wrap.clientWidth, 280);
  const height = Math.round(Math.max(minH, Math.min(maxH, width * ratio)));
  const narrow = width < 480;
  return {
    width, height, narrow,
    left: narrow ? 48 : 60,
    right: width - (narrow ? 10 : 20),
    top: 34,
    bottom: height - 46,
  };
}

/* ==========================================================
   1) DIAGRAM
   ========================================================== */
function setupDiagram() {
  const steps = document.querySelectorAll("#carbon-diagram .step");
  const box = document.getElementById("flow-explain");
  steps.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      steps.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      box.innerHTML = `<strong>Step ${i + 1}:</strong> ${btn.dataset.explain}`;
    });
  });
}

/* ==========================================================
   2) CHART 1: % of trees vs % of stored CO2, by size group
   Worked out from the raw data every time the page loads.
   ========================================================== */
const SIZE_GROUPS = [
  { label: "Under 10 cm", min: 0, max: 10 },
  { label: "10 to 20 cm", min: 10, max: 20 },
  { label: "20 to 40 cm", min: 20, max: 40 },
  { label: "40 to 80 cm", min: 40, max: 80 },
  { label: "Over 80 cm", min: 80, max: Infinity },
];

function sizeGroupStats() {
  return SIZE_GROUPS.map((g) => {
    const inGroup = trees.filter((t) => t.diameter >= g.min && t.diameter < g.max);
    const co2 = inGroup.reduce((sum, t) => sum + t.co2, 0);
    return {
      ...g,
      count: inGroup.length,
      pctTrees: (inGroup.length / trees.length) * 100,
      pctCo2: (co2 / totalCo2) * 100,
    };
  });
}

function drawSizeChart() {
  const chart = document.getElementById("size-chart");
  if (!chart) return;
  const MAX = 60; // longest bar = 60%
  const stats = sizeGroupStats();

  stats.forEach((g) => {
    const row = document.createElement("div");
    row.className = "size-group";
    row.innerHTML = `
      <span class="size-label">${g.label}<small>${g.count} tree${g.count === 1 ? "" : "s"}</small></span>
      <div class="hbar-row trees"><div class="hbar trees" data-w="${(g.pctTrees / MAX) * 100}"></div><span class="hbar-value">${fmt(g.pctTrees)}% of trees</span></div>
      <div class="hbar-row co2"><div class="hbar co2" data-w="${(g.pctCo2 / MAX) * 100}"></div><span class="hbar-value">${fmt(g.pctCo2, 1)}% of CO₂</span></div>
    `;
    chart.appendChild(row);
  });

  // Bars grow in when the chart scrolls into view
  const grow = () => chart.querySelectorAll(".hbar").forEach((b) => (b.style.width = `calc((100% - 100px) * ${b.dataset.w / 100})`));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { grow(); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(chart);
  } else {
    grow();
  }
}

/* ==========================================================
   3) INTERACTIVE 1: CALCULATOR
   ========================================================== */
const MODES = {
  diameter: { min: 5, max: 100, label: "Trunk diameter (cm)", note: "5 to 100 cm, measured straight across the trunk" },
  circumference: { min: 15, max: 300, label: "Trunk circumference (cm)", note: "15 to 300 cm, measured around the trunk" },
};

function setupCalculator() {
  const slider = document.getElementById("trunk-slider");
  const number = document.getElementById("trunk-number");
  if (!slider) return;
  const label = document.getElementById("trunk-label");
  const rangeNote = document.getElementById("trunk-range");
  const outKg = document.getElementById("out-kg");
  const outTonnes = document.getElementById("out-tonnes");
  const outSaplings = document.getElementById("out-saplings");
  const trunk = document.getElementById("tree-trunk");
  const canopy = document.getElementById("tree-canopy");
  const caption = document.getElementById("tree-caption");
  let mode = "diameter";

  function clamp(v) {
    const m = MODES[mode];
    return Math.min(m.max, Math.max(m.min, v));
  }

  function update(value) {
    const isCirc = mode === "circumference";
    const d = isCirc ? value / Math.PI : value;
    const kg = co2Kg(value, { circumference: isCirc });

    outKg.textContent = fmt(kg);
    outTonnes.textContent = kg >= 1000 ? `That's about ${fmt(kg / 1000, 1)} tonnes.` : "";

    const n = Math.round(kg / SAPLING_KG);
    if (kg < SAPLING_KG) outSaplings.textContent = "That's less than one ten-centimeter sapling. It's still a young tree itself!";
    else outSaplings.textContent = `That's as much as ${fmt(n)} ten-centimeter sapling${n === 1 ? "" : "s"}.`;

    slider.setAttribute("aria-valuetext", `${fmt(value, value % 1 ? 1 : 0)} cm, stores about ${fmt(kg)} kilograms of CO2`);

    // Grow the drawing: trunk gets wider and taller, crown gets bigger
    const t = Math.sqrt((Math.min(Math.max(d, 5), 100) - 5) / 95); // 0 → 1
    const width = 4 + Math.min(d, 100) * 0.42;
    const height = 40 + 100 * t;
    const crown = 0.45 + 0.55 * t;
    trunk.style.transform = `translate(100px, 210px) scale(${width}, ${-height})`;
    canopy.style.transform = `translate(100px, ${210 - height + 8 * crown}px) scale(${crown})`;

    caption.textContent = isCirc
      ? `Around: ${fmt(value, value % 1 ? 1 : 0)} cm → across: ${fmt(d, 1)} cm`
      : `Across: ${fmt(value, value % 1 ? 1 : 0)} cm`;
  }

  // Switching between "around" and "across" converts the current number
  document.querySelectorAll('input[name="measure-mode"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const old = parseFloat(number.value) || parseFloat(slider.value);
      const oldD = mode === "circumference" ? old / Math.PI : old;
      mode = radio.value;
      const m = MODES[mode];
      const next = clamp(Math.round(mode === "circumference" ? oldD * Math.PI : oldD));
      slider.min = number.min = m.min;
      slider.max = number.max = m.max;
      slider.value = number.value = next;
      label.textContent = m.label;
      rangeNote.textContent = m.note;
      update(next);
    });
  });

  // Slider → number box
  slider.addEventListener("input", () => {
    number.value = slider.value;
    update(parseFloat(slider.value));
  });

  // Number box → slider (updates while typing if the number is in range)
  number.addEventListener("input", () => {
    const v = parseFloat(number.value);
    const m = MODES[mode];
    if (!isNaN(v) && v >= m.min && v <= m.max) {
      slider.value = v;
      update(v);
    }
  });
  // When you leave the box, fix numbers that are out of range
  number.addEventListener("change", () => {
    let v = parseFloat(number.value);
    if (isNaN(v)) v = parseFloat(slider.value);
    v = clamp(v);
    number.value = v;
    slider.value = v;
    update(v);
  });

  update(parseFloat(slider.value));
}

/* ==========================================================
   4) CHART 2: the formula curve, 5 to 80 cm
   ========================================================== */
const TEST_SIZES = [5, 10, 15, 20, 30, 40, 50, 60, 70, 80];

function drawCurveChart() {
  const wrap = document.getElementById("curve-chart");
  if (!wrap) return;
  wrap.innerHTML = "";
  const b = chartBox(wrap, 0.56, 260, 380);
  const svg = svgEl("svg", { viewBox: `0 0 ${b.width} ${b.height}`, "aria-hidden": "true" }, wrap);
  const x = scale(0, 80, b.left, b.right);
  const y = scale(0, 9000, b.bottom, b.top);
  drawAxes(svg, x, y, { ...b, yTicks: [0, 3000, 6000, 9000], xTicks: [0, 10, 20, 40, 60, 80] });

  // Smooth curve straight from the formula
  let d = "";
  for (let cm = 5; cm <= 80; cm += 0.5) {
    const raw = Math.exp(-2.48 + 2.4835 * Math.log(cm)) * 0.5 * 3.67;
    d += `${d ? "L" : "M"}${x(cm).toFixed(1)},${y(raw).toFixed(1)}`;
  }
  svgEl("path", { class: "curve-line", d }, svg);

  // Dots at the test sizes; 10 cm and 40 cm get the callout
  TEST_SIZES.forEach((cm) => {
    const callout = cm === 10 || cm === 40;
    svgEl("circle", { class: "curve-dot" + (callout ? " callout" : ""), cx: x(cm), cy: y(co2Kg(cm)), r: callout ? 6 : 4 }, svg);
  });

  // Labels for the two callout trees
  const label = (cm, dx, dy, anchor) => {
    const t = svgEl("text", { class: "callout-text", x: x(cm) + dx, y: y(co2Kg(cm)) + dy, "text-anchor": anchor }, svg);
    t.innerHTML = `<tspan class="strong">${cm} cm</tspan> = ${fmt(co2Kg(cm))} kg`;
  };
  label(10, 8, b.narrow ? -26 : -14, "start");
  label(40, -10, -12, "end");
  label(80, 0, -14, "end");

  // The big point: 4× wider, ~30× more CO2
  const note = svgEl("text", { class: "callout-text", x: x(b.narrow ? 8 : 12), y: y(b.narrow ? 6600 : 6300), "text-anchor": "start" }, svg);
  note.innerHTML = `<tspan class="strong">4 times wider,</tspan><tspan x="${x(b.narrow ? 8 : 12)}" dy="18">about 30 times more CO₂</tspan>`;
  svgEl("path", {
    class: "callout-bracket",
    d: `M${x(10)},${y(co2Kg(10)) - 22} L${x(10)},${y(b.narrow ? 5000 : 4800)} L${x(40)},${y(b.narrow ? 5000 : 4800)} L${x(40)},${y(co2Kg(40)) - 30}`,
  }, svg);

  // Hover anywhere: snap to the nearest test size and show its numbers
  const tip = makeTip(wrap);
  const hover = svgEl("circle", { r: 7, fill: "none", stroke: "#1b1b1b", "stroke-width": 2, opacity: 0 }, svg);
  const overlay = svgEl("rect", { x: b.left, y: b.top, width: b.right - b.left, height: b.bottom - b.top, fill: "transparent" }, svg);
  overlay.addEventListener("pointermove", (e) => {
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * b.width;
    const nearest = TEST_SIZES.reduce((a, c) => (Math.abs(x(c) - px) < Math.abs(x(a) - px) ? c : a));
    const cx = x(nearest), cy = y(co2Kg(nearest));
    hover.setAttribute("cx", cx); hover.setAttribute("cy", cy); hover.setAttribute("opacity", 1);
    const k = rect.width / b.width;
    tip.show(`<b>${nearest} cm</b> wide<br>${fmt(co2Kg(nearest))} kg of CO₂`, cx * k, cy * k);
  });
  overlay.addEventListener("pointerleave", () => { hover.setAttribute("opacity", 0); tip.hide(); });
}

/* ==========================================================
   5) INTERACTIVE 3: SCATTER PLOT OF OUR 87 TREES
   Each survey table gets its own color AND shape,
   so you never need color alone to tell them apart.
   ========================================================== */
const TABLE_STYLE = {
  1: { color: "#0072B2", shape: "circle" },
  2: { color: "#E69F00", shape: "square" },
  3: { color: "#009E73", shape: "triangle" },
  4: { color: "#CC79A7", shape: "diamond" },
  5: { color: "#D55E00", shape: "down" },
  6: { color: "#56B4E9", shape: "plus" },
};
let highlightedTable = null; // null = show all

// Path for each marker shape, centered on (x, y)
function shapePath(shape, x, y, s) {
  switch (shape) {
    case "square": return `M${x - s * 0.85},${y - s * 0.85}h${s * 1.7}v${s * 1.7}h${-s * 1.7}z`;
    case "triangle": return `M${x},${y - s * 1.1}L${x + s},${y + s * 0.75}L${x - s},${y + s * 0.75}z`;
    case "down": return `M${x},${y + s * 1.1}L${x + s},${y - s * 0.75}L${x - s},${y - s * 0.75}z`;
    case "diamond": return `M${x},${y - s * 1.15}L${x + s},${y}L${x},${y + s * 1.15}L${x - s},${y}z`;
    case "plus": {
      const a = s * 0.38, c = s * 1.1;
      return `M${x - a},${y - c}h${2 * a}v${c - a}h${c - a}v${2 * a}h${a - c}v${c - a}h${-2 * a}v${a - c}h${a - c}v${-2 * a}h${c - a}z`;
    }
    default: return `M${x - s},${y}a${s},${s} 0 1,0 ${2 * s},0a${s},${s} 0 1,0 ${-2 * s},0`;
  }
}

function setupScatterControls() {
  const filter = document.getElementById("table-filter");
  if (!filter) return;
  const makeChip = (table, text) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.setAttribute("aria-pressed", table === null ? "true" : "false");
    if (table !== null) {
      const st = TABLE_STYLE[table];
      btn.innerHTML = `<svg viewBox="-7 -7 14 14" aria-hidden="true"><path d="${shapePath(st.shape, 0, 0, 5.5)}" fill="${st.color}"/></svg>`;
    }
    btn.append(text);
    btn.addEventListener("click", () => {
      highlightedTable = table;
      filter.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === btn)));
      applyHighlight();
    });
    filter.appendChild(btn);
  };
  makeChip(null, "All tables");
  for (let t = 1; t <= 6; t++) makeChip(t, `Table ${t}`);

  // Fill in the table view (biggest CO2 first)
  const tbody = document.querySelector("#tree-table tbody");
  [...trees].sort((a, b) => b.co2 - a.co2).forEach((t) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${t.table}</td><td>${t.species}</td><td>${t.value}</td><td>${fmt(t.diameter, 1)}</td><td>${fmt(t.co2)}</td>`;
    tbody.appendChild(tr);
  });
}

function applyHighlight() {
  document.querySelectorAll("#scatter-chart .tree-mark").forEach((m) => {
    m.classList.toggle("dim", highlightedTable !== null && Number(m.dataset.table) !== highlightedTable);
  });
}

function drawScatter() {
  const wrap = document.getElementById("scatter-chart");
  if (!wrap) return;
  wrap.innerHTML = "";
  const b = chartBox(wrap, 0.6, 300, 460);
  const svg = svgEl("svg", { viewBox: `0 0 ${b.width} ${b.height}`, "aria-hidden": "true" }, wrap);
  const x = scale(0, 90, b.left, b.right);
  const y = scale(0, 10000, b.bottom, b.top);
  drawAxes(svg, x, y, { ...b, yTicks: [0, 2500, 5000, 7500, 10000], xTicks: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90] });

  // Formula curve behind the dots
  let d = "";
  for (let cm = 2; cm <= 88; cm += 0.5) {
    const raw = Math.exp(-2.48 + 2.4835 * Math.log(cm)) * 0.5 * 3.67;
    d += `${d ? "L" : "M"}${x(cm).toFixed(1)},${y(raw).toFixed(1)}`;
  }
  svgEl("path", { class: "formula-line", d }, svg);
  const fl = svgEl("text", { class: "axis-title", x: x(73), y: y(4300), "text-anchor": "start" }, svg);
  fl.textContent = "formula";

  const tip = makeTip(wrap);
  const size = b.narrow ? 4.5 : 5.5;
  trees.forEach((t) => {
    const st = TABLE_STYLE[t.table];
    const cx = x(t.diameter), cy = y(t.co2);
    // Big invisible circle so the dot is easy to hover or tap
    const hit = svgEl("circle", { class: "hit", cx, cy, r: 10 }, svg);
    const mark = svgEl("path", { class: "tree-mark", d: shapePath(st.shape, cx, cy, size), fill: st.color, "data-table": t.table }, svg);
    const show = () => {
      svg.querySelectorAll(".tree-mark.is-hover").forEach((m) => m.classList.remove("is-hover"));
      mark.classList.add("is-hover");
      const k = svg.getBoundingClientRect().width / b.width;
      tip.show(`<b>${t.species}</b> (table ${t.table})<br>${fmt(t.diameter, 1)} cm wide<br>${fmt(t.co2)} kg of CO₂`, cx * k, cy * k);
    };
    hit.addEventListener("pointerenter", show);
    hit.addEventListener("pointerdown", show);
    hit.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") { mark.classList.remove("is-hover"); tip.hide(); }
    });
  });
  // Tapping empty space hides the tooltip on phones
  svg.addEventListener("pointerdown", (e) => {
    if (!e.target.classList.contains("hit")) {
      svg.querySelectorAll(".tree-mark.is-hover").forEach((m) => m.classList.remove("is-hover"));
      tip.hide();
    }
  });
  applyHighlight();
}

/* ==========================================================
   6) INTERACTIVE 2: CUT ONE OR PLANT MANY?
   ========================================================== */
function setupCutOrPlant() {
  const buttons = document.querySelectorAll("#cut-or-plant .size-btn");
  if (!buttons.length) return;
  const text = document.getElementById("swap-text");
  const grid = document.getElementById("sapling-grid");
  const bigLabel = document.getElementById("swap-big-label");
  const bigIcon = document.getElementById("big-tree-icon");

  function show(d) {
    const kg = co2Kg(d);
    const n = Math.round(kg / SAPLING_KG);
    text.innerHTML = `Cutting down one <strong class="cut">${d} cm</strong> tree releases about <strong class="cut">${fmt(kg)} kg</strong> of stored CO₂. To store the same amount right away, you'd need about <strong>${fmt(n)}</strong> young 10 cm trees.`;
    bigLabel.textContent = `1 tree, ${d} cm`;
    bigIcon.style.width = 44 + (d - 40) * 0.6 + "px";

    grid.setAttribute("aria-label", `${n} sapling icons`);
    grid.innerHTML = "";
    const step = Math.min(14, 1100 / n); // whole grid finishes in about a second
    for (let i = 0; i < n; i++) {
      const s = svgEl("svg", { viewBox: "0 0 20 24", "aria-hidden": "true" });
      svgEl("use", { href: "#sapling-icon" }, s);
      s.style.animationDelay = Math.round(i * step) + "ms";
      grid.appendChild(s);
    }
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      show(Number(btn.dataset.d));
    });
  });
  show(40);
}

/* ---------- Start everything when the page loads ---------- */
setupDiagram();
drawSizeChart();
setupCalculator();
drawCurveChart();
setupScatterControls();
drawScatter();
setupCutOrPlant();

// Redraw the two SVG charts when the screen width changes (phone rotation, resizing)
let lastWidth = window.innerWidth;
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    drawCurveChart();
    drawScatter();
  }, 150);
});
