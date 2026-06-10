const fs = require("fs");
const vm = require("vm");

const REQUIRED_FIELDS = [
  "id",
  "name",
  "aliases",
  "nozzleTempC",
  "bedTempC",
  "requiresEnclosure",
  "difficulty",
  "strength",
  "toughness",
  "heatResistance",
  "uvResistance",
  "flexibility",
  "odorLevel",
  "moistureSensitivity",
  "priceBandCnyPerKg",
  "bestFor",
  "avoidFor",
  "notes",
  "sources"
];

function readJsonData() {
  return JSON.parse(fs.readFileSync("data/filaments.json", "utf8"));
}

function readBrowserData() {
  const code = fs.readFileSync("src/filaments.js", "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox, { filename: "src/filaments.js" });
  return sandbox.window.FILAMENT_DATA;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function parseRangeMax(value) {
  const matches = String(value || "").match(/\d+/g);
  return Math.max(...matches.map(Number));
}

function includesText(item, keyword) {
  return [
    item.id,
    item.name,
    ...(item.aliases || []),
    ...(item.bestFor || []),
    ...(item.avoidFor || []),
    item.notes
  ].join(" ").toLowerCase().includes(keyword.toLowerCase());
}

function validateItem(item) {
  for (const field of REQUIRED_FIELDS) {
    assert(Object.prototype.hasOwnProperty.call(item, field), `${item.id || "unknown"} missing ${field}`);
  }
  assert(/^\d+-\d+$/.test(item.nozzleTempC), `${item.id} nozzleTempC must be a range`);
  assert(/^\d+-\d+$/.test(item.bedTempC), `${item.id} bedTempC must be a range`);
  assert(parseRangeMax(item.nozzleTempC) >= 220 || item.id === "pla", `${item.id} nozzle range looks too low`);
  assert(Array.isArray(item.aliases), `${item.id} aliases must be an array`);
  assert(Array.isArray(item.bestFor) && item.bestFor.length > 0, `${item.id} bestFor is required`);
  assert(Array.isArray(item.avoidFor) && item.avoidFor.length > 0, `${item.id} avoidFor is required`);
  assert(Array.isArray(item.sources) && item.sources.length > 0, `${item.id} sources are required`);
  for (const key of ["difficulty", "strength", "toughness", "heatResistance", "uvResistance", "flexibility", "odorLevel", "moistureSensitivity"]) {
    assert(Number.isInteger(item[key]) && item[key] >= 1 && item[key] <= 5, `${item.id} ${key} must be 1-5`);
  }
}

function issueCountForOpenPrinter(item) {
  let count = 0;
  if (item.requiresEnclosure) count += 1;
  if ((item.avoidFor || []).includes("无封箱打印")) count += 1;
  return count;
}

function main() {
  const data = readJsonData();
  const browserData = readBrowserData();
  assert(JSON.stringify(data) === JSON.stringify(browserData), "data/filaments.json and src/filaments.js must stay in sync");
  assert(data.length >= 10, "expected at least 10 filament records");

  const ids = new Set();
  for (const item of data) {
    validateItem(item);
    assert(!ids.has(item.id), `duplicate id ${item.id}`);
    ids.add(item.id);
  }

  const plaResults = data.filter((item) => includesText(item, "PLA"));
  assert(plaResults.some((item) => item.id === "pla"), "search PLA should include PLA");
  assert(plaResults.some((item) => item.id === "pla-plus"), "search PLA should include PLA+");

  const outdoorCandidates = data
    .filter((item) => includesText(item, "户外") || includesText(item, "耐候"))
    .sort((a, b) => (b.uvResistance + b.heatResistance) - (a.uvResistance + a.heatResistance));
  assert(outdoorCandidates[0].id === "asa", "ASA should be the strongest outdoor recommendation");

  for (const id of ["abs", "asa", "pc"]) {
    const item = data.find((entry) => entry.id === id);
    assert(issueCountForOpenPrinter(item) > 0, `${id} should be marked risky for open printers`);
  }

  console.log(`Verified ${data.length} filament records.`);
  console.log("Search, outdoor recommendation, and open-printer checks passed.");
}

main();
