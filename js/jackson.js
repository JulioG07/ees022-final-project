/* ==========================================================
   jackson.js — Jackson's tab: "When forests get too crowded"
   1) Our class data: the "Lehigh Tree Sample" (10 trees)
   2) Diagram: click a step to see how crowding leads to fire
   3) Chart 1: species in the sample (Norway maple highlighted)
   4) Chart 2: trunk size (DBH) of every tree, largest first
   Every number on the page comes from the data below,
   so if the data changes, the charts and stats change too.
   ========================================================== */

/* ---------- 1) DATA ----------
   Vegetation survey from a forest near Lehigh.
   DBH = trunk diameter at breast height (1.4 m above the ground), in cm.
   Species names cleaned up: the original sheet said "Tulip", "American Tulip",
   "Oak Tree", and "Sugar maple" inconsistently. */
const SAMPLE = [
  { tree: 1, dbh: 46, species: "Tulip tree" },
  { tree: 2, dbh: 55, species: "Oak" },
  { tree: 3, dbh: 20, species: "Sugar maple" },
  { tree: 4, dbh: 39, species: "Norway maple" },
  { tree: 5, dbh: 5, species: "Chestnut oak" },
  { tree: 6, dbh: 18, species: "Tulip tree" },
  { tree: 7, dbh: 23, species: "Sugar maple" },
  { tree: 8, dbh: 18, species: "American beech" },
  { tree: 9, dbh: 23, species: "Oak" },
  { tree: 10, dbh: 19, species: "Tulip tree" },
];

// The only invasive species in the sample (listed by PA DCNR). Red and sugar maples are native.
const INVASIVE = new Set(["Norway maple"]);

// Trees under this width count as "small" (crowded, competing for light)
const SMALL_DBH = 25;

/* ---------- Numbers worked out from the data ---------- */
function speciesCounts(data) {
  const counts = new Map();
  data.forEach((t) => counts.set(t.species, (counts.get(t.species) || 0) + 1));
  // Most common first; ties keep native species ahead of the invasive one, then A to Z
  return [...counts.entries()]
    .map(([species, count]) => ({ species, count, invasive: INVASIVE.has(species) }))
    .sort((a, b) => b.count - a.count || a.invasive - b.invasive || a.species.localeCompare(b.species));
}

function sampleStats(data) {
  const sorted = [...data].sort((a, b) => b.dbh - a.dbh);
  const small = data.filter((t) => t.dbh < SMALL_DBH);
  const large = data.filter((t) => t.dbh >= SMALL_DBH);
  const invasiveRank = sorted.findIndex((t) => INVASIVE.has(t.species)) + 1;
  return {
    total: data.length,
    speciesCount: new Set(data.map((t) => t.species)).size,
    meanDbh: data.reduce((sum, t) => sum + t.dbh, 0) / data.length,
    smallCount: small.length,
    largeCount: large.length,
    largeMin: Math.min(...large.map((t) => t.dbh)),
    largeMax: Math.max(...large.map((t) => t.dbh)),
    invasiveRank,          // Norway maple's place by size (1 = biggest)
    sorted,
  };
}

// Lets a test script (Node) check the numbers. Browsers skip this.
if (typeof module !== "undefined") module.exports = { SAMPLE, speciesCounts, sampleStats };

/* ==========================================================
   Everything below draws the page (browser only)
   ========================================================== */
if (typeof document !== "undefined") {
  const stats = sampleStats(SAMPLE);
  const fmt1 = (n) => n.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const ordinal = (n) => n + (["th", "st", "nd", "rd"][(n % 100 >> 3) ^ 1 && n % 10] || "th");

  /* ---------- Fill in the numbers in the text ---------- */
  const fills = {
    total: stats.total,
    species: stats.speciesCount,
    mean: fmt1(stats.meanDbh),
    small: stats.smallCount,
    large: stats.largeCount,
    "large-range": `${stats.largeMin}–${stats.largeMax}`,
    "invasive-rank": ordinal(stats.invasiveRank),
  };
  document.querySelectorAll("[data-fill]").forEach((el) => {
    if (fills[el.dataset.fill] !== undefined) el.textContent = fills[el.dataset.fill];
  });

  /* ---------- 2) DIAGRAM: click a step ---------- */
  const steps = document.querySelectorAll("#fire-diagram .step");
  const explain = document.getElementById("flow-explain");
  steps.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      steps.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      explain.innerHTML = `<strong>Step ${i + 1}:</strong> ${btn.dataset.explain}`;
    });
  });

  /* ---------- Bars grow in when a chart scrolls into view ---------- */
  function growOnScroll(chart) {
    // Bars share the track with their value text, so they use the space left after --value-room
    const grow = () => chart.querySelectorAll(".hbar").forEach((b) => (b.style.width = `calc((100% - var(--value-room)) * ${b.dataset.w / 100})`));
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { grow(); io.disconnect(); }
      }, { threshold: 0.3 });
      io.observe(chart);
    } else {
      grow();
    }
  }

  // One bar row: label on the left, bar + value on the right
  function barRow({ label, sub, value, max, invasive, valueText }) {
    const row = document.createElement("div");
    row.className = "bar-row" + (invasive ? " invasive" : "");
    row.innerHTML = `
      <span class="bar-label">${label}${sub ? `<small>${sub}</small>` : ""}</span>
      <span class="bar-track">
        <span class="hbar ${invasive ? "invasive" : "native"}" data-w="${(value / max) * 100}"></span>
        <span class="bar-value">${valueText}${invasive ? ' <span class="tag">Invasive</span>' : ""}</span>
      </span>`;
    return row;
  }

  /* ---------- 3) CHART 1: species in the sample ---------- */
  const speciesChart = document.getElementById("species-chart");
  if (speciesChart) {
    const counts = speciesCounts(SAMPLE);
    const max = counts[0].count + 1; // leave room for the labels
    counts.forEach((s) => {
      speciesChart.appendChild(barRow({
        label: s.species,
        value: s.count,
        max,
        invasive: s.invasive,
        valueText: `${s.count} tree${s.count === 1 ? "" : "s"}`,
      }));
    });
    speciesChart.setAttribute("aria-label",
      `Bar chart of the ${stats.total} trees by species: ` +
      counts.map((s) => `${s.species}, ${s.count}${s.invasive ? " (invasive)" : ""}`).join("; ") + ".");
    growOnScroll(speciesChart);
  }

  /* ---------- 4) CHART 2: trunk size of every tree, largest first ---------- */
  const dbhChart = document.getElementById("dbh-chart");
  if (dbhChart) {
    const MAX = 60; // cm, a little past the biggest tree (55 cm)
    dbhChart.style.setProperty("--avgf", stats.meanDbh / MAX); // where the average line sits (0 to 1)

    const group = (text, cls) => {
      const h = document.createElement("p");
      h.className = "bar-group " + cls;
      h.textContent = text;
      dbhChart.appendChild(h);
    };
    group(`${stats.largeCount} large trees (${stats.largeMin}–${stats.largeMax} cm)`, "large");
    stats.sorted.forEach((t, i) => {
      if (i === stats.largeCount) group(`${stats.smallCount} smaller trees (under ${SMALL_DBH} cm), competing for light, water and space`, "small");
      dbhChart.appendChild(barRow({
        label: t.species,
        sub: `Tree ${t.tree}`,
        value: t.dbh,
        max: MAX,
        invasive: INVASIVE.has(t.species),
        valueText: `${t.dbh} cm`,
      }));
    });

    // Dashed line marking the average trunk width
    const avg = document.createElement("div");
    avg.className = "avg-line";
    avg.setAttribute("aria-hidden", "true");
    avg.innerHTML = `<span>Average: ${fmt1(stats.meanDbh)} cm</span>`;
    dbhChart.appendChild(avg);

    dbhChart.setAttribute("aria-label",
      `Bar chart of trunk width for each of the ${stats.total} trees, largest first: ` +
      stats.sorted.map((t) => `${t.species} ${t.dbh} cm`).join(", ") +
      `. Average ${fmt1(stats.meanDbh)} cm. ${stats.smallCount} of ${stats.total} trees are under ${SMALL_DBH} cm.`);
    growOnScroll(dbhChart);
  }
}
