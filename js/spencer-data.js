/* ==========================================================
   spencer-data.js — Spencer's tab: "Earth's natural CO2 vacuum"
   1) The ONE shared formula every chart and tool uses
   2) Our class's raw tree data (Section 061, Sept. 10, 2026)
   ========================================================== */

/* ---------- 1) SHARED FORMULA ----------
   CO2 stored (kg) from trunk diameter (cm):
     above-ground dry weight = exp(-2.48 + 2.4835 × ln(d))   (Jenkins et al. 2003, mixed hardwoods)
     carbon  = weight × 0.5     (about half of dry wood is carbon)
     CO2     = carbon × 3.67    (each kg of carbon = 3.67 kg of CO2)
   Pass { circumference: true } if the number is the distance AROUND the trunk. */
function co2Kg(value, options) {
  const d = options && options.circumference ? value / Math.PI : value;
  if (!(d > 0)) return 0;
  return Math.round(Math.exp(-2.48 + 2.4835 * Math.log(d)) * 0.5 * 3.67);
}

/* ---------- 2) RAW DATA ----------
   EES 022 Section 061 field data, measured at 1.4 m (chest height).
   The spreadsheet column says "diameter", but values up to 269 cm are too big
   for these woods, so we treat every value as CIRCUMFERENCE (cm). */
const TREES = [
  // Table 1
  { table: 1, value: 24.5, species: "Virginia creeper" },
  { table: 1, value: 176, species: "Dicot" },
  { table: 1, value: 22.5, species: "Japanese barberry" },
  { table: 1, value: 127, species: "Sweet birch" },
  { table: 1, value: 22.5, species: "Dicot" },
  { table: 1, value: 11.5, species: "Dicot" },
  { table: 1, value: 85.5, species: "Dicot" },
  { table: 1, value: 34.5, species: "Dicot" },
  { table: 1, value: 25, species: "Dicot" },
  { table: 1, value: 42.5, species: "Dicot" },
  { table: 1, value: 21.5, species: "Dicot" },
  { table: 1, value: 59.5, species: "Dicot" },
  { table: 1, value: 88, species: "Dicot" },
  { table: 1, value: 74, species: "Sweet birch" },
  { table: 1, value: 180, species: "Dicot" },
  // Table 2
  { table: 2, value: 40, species: "Lea oak" },
  { table: 2, value: 180, species: "Tulip tree" },
  { table: 2, value: 42, species: "American beech" },
  { table: 2, value: 48, species: "Maple" },
  { table: 2, value: 24, species: "Maple" },
  { table: 2, value: 60, species: "Swamp poplar" },
  { table: 2, value: 14, species: "Striped goosefoot" },
  { table: 2, value: 17, species: "Eastern hemlock" },
  { table: 2, value: 220, species: "Lea oak" },
  { table: 2, value: 36, species: "Black gum" },
  { table: 2, value: 29, species: "Unidentified" },
  { table: 2, value: 15, species: "Unidentified" },
  { table: 2, value: 67, species: "American beech" },
  { table: 2, value: 65, species: "Oak" },
  { table: 2, value: 62, species: "Chinkapin oak" },
  // Table 3
  { table: 3, value: 18.5, species: "Dicot" },
  { table: 3, value: 46.2, species: "Dicot" },
  { table: 3, value: 78, species: "Dicot" },
  { table: 3, value: 22, species: "Chestnut oak" },
  { table: 3, value: 10.9, species: "Birch family" },
  { table: 3, value: 86.6, species: "Dicot" },
  { table: 3, value: 26.6, species: "American tulip tree" },
  { table: 3, value: 6.8, species: "Unidentified" },
  { table: 3, value: 9.6, species: "Birch/oak" },
  { table: 3, value: 30.4, species: "Dicot" },
  { table: 3, value: 12, species: "Dicot" },
  { table: 3, value: 45, species: "Dicot" },
  { table: 3, value: 9.7, species: "Dicot" },
  // Table 4
  { table: 4, value: 18, species: "Northern spicebush" },
  { table: 4, value: 10, species: "Black tupelo" },
  { table: 4, value: 27, species: "Northern spicebush" },
  { table: 4, value: 20, species: "Northern spicebush" },
  { table: 4, value: 20.5, species: "Northern spicebush" },
  { table: 4, value: 19.5, species: "Sassafras" },
  { table: 4, value: 16.5, species: "Sassafras" },
  { table: 4, value: 21.5, species: "Sassafras" },
  { table: 4, value: 24, species: "American tulip tree" },
  { table: 4, value: 30.5, species: "American tulip tree" },
  { table: 4, value: 28, species: "Sassafras" },
  { table: 4, value: 32.5, species: "American tulip tree" },
  { table: 4, value: 15, species: "Black tupelo" },
  { table: 4, value: 24, species: "Northern spicebush" },
  { table: 4, value: 18.7, species: "Sassafras" },
  // Table 5
  { table: 5, value: 53.5, species: "Oak" },
  { table: 5, value: 85, species: "American tulip tree" },
  { table: 5, value: 13.5, species: "Hickory" },
  { table: 5, value: 24, species: "American tulip tree" },
  { table: 5, value: 32, species: "Dicot" },
  { table: 5, value: 24, species: "Sweet birch" },
  { table: 5, value: 28, species: "Hickory" },
  { table: 5, value: 14, species: "Red maple" },
  { table: 5, value: 13, species: "Hickory" },
  { table: 5, value: 70, species: "American tulip tree" },
  { table: 5, value: 17, species: "Dicot" },
  { table: 5, value: 71, species: "Hickory" },
  { table: 5, value: 175, species: "American tulip tree" },
  { table: 5, value: 22.5, species: "Maple family" },
  { table: 5, value: 40, species: "Maple family" },
  // Table 6
  { table: 6, value: 19.05, species: "Dicot" },
  { table: 6, value: 86.36, species: "Birch" },
  { table: 6, value: 22.86, species: "Dicot" },
  { table: 6, value: 27.94, species: "Dicot" },
  { table: 6, value: 15.24, species: "American witch hazel" },
  { table: 6, value: 210.82, species: "Walnut" },
  { table: 6, value: 114.3, species: "Birch" },
  { table: 6, value: 88.9, species: "Black cherry" },
  { table: 6, value: 73.66, species: "Dicot" },
  { table: 6, value: 17.78, species: "American witch hazel" },
  { table: 6, value: 68.58, species: "Conifer (Pinales)" },
  { table: 6, value: 58.42, species: "Hickory" },
  { table: 6, value: 63.5, species: "Dicot" },
  { table: 6, value: 269.24, species: "Dicot" },
];

// Lets the test script (Node) load this file too. Browsers ignore this line.
if (typeof module !== "undefined") module.exports = { co2Kg, TREES };
