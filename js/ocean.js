/* ==========================================================
   ocean.js — Julio's tab
   1) Draws the September vs. October sunlight chart
   2) Runs the "What if this roof had solar panels?" calculator
   ========================================================== */

/* ---------- 1) SUNLIGHT CHART ---------- */

// Our class measurements at Goodman (W/m²) and the expected (reference) values at 40°N
const sunData = [
  { month: "September", measured: 325, err: 176, reference: 347 },
  { month: "October",   measured: 46,  err: 40,  reference: 260 },
];

// Top of the chart in W/m² (a bit above the tallest whisker: 325 + 176 = 501)
const CHART_MAX = 550;

// Turns a W/m² value into a height percentage of the chart
function pct(value) {
  return (value / CHART_MAX) * 100 + "%";
}

function drawSunChart() {
  const chart = document.getElementById("sun-chart");
  if (!chart) return;

  sunData.forEach((d) => {
    // One group per month: measured bar + reference bar side by side
    const group = document.createElement("div");
    group.className = "month";
    group.innerHTML = `
      <div class="bar measured" style="height:${pct(d.measured)}"></div>
      <div class="bar reference" style="height:${pct(d.reference)}">
        <span class="bar-value">${d.reference}</span>
      </div>
      <span class="month-label">${d.month}</span>
    `;

    // Whisker (error bar) + its label, positioned against the full month column
    const measuredBar = group.querySelector(".measured");
    const low = Math.max(d.measured - d.err, 0);
    const high = d.measured + d.err;

    const whisker = document.createElement("span");
    whisker.className = "whisker";
    // Whisker lives inside the measured bar, so convert to % of the bar's own height
    whisker.style.bottom = (low / d.measured) * 100 + "%";
    whisker.style.height = ((high - low) / d.measured) * 100 + "%";
    measuredBar.appendChild(whisker);

    // Measured value label sits just above the top of the whisker
    const label = document.createElement("span");
    label.className = "bar-value measured-value";
    label.textContent = `${d.measured} ± ${d.err}`;
    label.style.bottom = `calc(${(high / d.measured) * 100}% + 4px)`;
    measuredBar.appendChild(label);

    chart.appendChild(group);
  });
}

/* ---------- 2) ROOF CALCULATOR ---------- */

// Fixed values (explained on the page under "How it works")
const USABLE_SHARE = 0.6;          // panels fit on about 60% of a roof
const KWH_PER_M2 = 88;             // kWh per m² of panel per year (Lab 12 design)
const CO2_PER_KWH = 0.000672;      // metric tons CO₂ avoided per kWh (EPA)
const CO2_PER_CAR = 4.29;          // metric tons CO₂ per car per year (EPA)
const LEHIGH_KWH = 63750000;       // Lehigh's yearly electricity use
const OCEAN_SHARE = 0.30;          // the ocean absorbs about 30% of the CO₂ we release (NOAA)

// Grab the calculator's inputs and outputs
const buildingSelect = document.getElementById("building");
const areaSlider = document.getElementById("area");
const areaOut = document.getElementById("area-out");
const rKwh = document.getElementById("r-kwh");
const rCo2 = document.getElementById("r-co2");
const rCars = document.getElementById("r-cars");
const rOcean = document.getElementById("r-ocean");
const rShare = document.getElementById("r-share");

// Adds commas: 151985 → "151,985"
function fmt(n, decimals = 0) {
  return n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

// Does the math for a roof size and shows the results
function updateResults(roofArea) {
  const panelArea = roofArea * USABLE_SHARE;
  const kwh = panelArea * KWH_PER_M2;
  const co2 = kwh * CO2_PER_KWH;
  const cars = co2 / CO2_PER_CAR;
  const share = (kwh / LEHIGH_KWH) * 100;
  const oceanCo2 = co2 * OCEAN_SHARE;   // part of the avoided CO₂ that would have ended up in the ocean

  areaOut.textContent = fmt(roofArea);
  rKwh.textContent = fmt(kwh);
  rCo2.textContent = fmt(co2, 1);
  rCars.textContent = fmt(cars);
  rOcean.textContent = fmt(oceanCo2);
  rShare.textContent = `That's ${fmt(panelArea)} m² of panels, covering about ${fmt(share, 2)}% of Lehigh's yearly electricity.`;
}

// Picking a building moves the slider to that roof's size
buildingSelect.addEventListener("change", () => {
  if (buildingSelect.value === "custom") return; // keep whatever the slider says
  const area = parseFloat(buildingSelect.value);
  areaSlider.value = Math.round(area);
  updateResults(area);
});

// Dragging the slider switches the dropdown to "Custom size"
areaSlider.addEventListener("input", () => {
  buildingSelect.value = "custom";
  updateResults(parseFloat(areaSlider.value));
});

/* ---------- Start everything when the page loads ---------- */
drawSunChart();
updateResults(parseFloat(buildingSelect.value)); // show the library's numbers first
