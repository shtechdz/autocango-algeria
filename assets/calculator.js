"use strict";

const $ = id => document.getElementById(id);
let vehicles = [];

const number = id => {
  const value = Number($(id).value);
  return Number.isFinite(value) && value > 0 ? value : 0;
};

const money = (value, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(value);

function selectedVehicle() {
  return vehicles.find(v => String(v.listing_id) === $("vehicle").value);
}

function personalReduction(car) {
  if ($("personalEligible").value !== "yes") return 0;

  const cc = Number(car?.engine_capacity_cc);
  if (!Number.isFinite(cc) || cc <= 0) return 0;

  return cc <= 1800 ? 0.50 : 0.20;
}

function updateCustomsUsd() {
  const rate = number("exchange");
  const customs = number("customs");
  $("customsUsd").textContent = rate ? money(customs / rate) : "Exchange rate required";
}

function ageWarning(car) {
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(String(car.registration_date || ""));
  if (!m) return "Registration date unknown: the three-year age threshold cannot be checked.";

  // Missing month/day: use the earliest possible date.
  const limit = new Date(Date.UTC(+m[1] + 3, (+m[2] || 1) - 1, +m[3] || 1));
  const date = limit.toISOString().slice(0, 10);

  return `Three-year age threshold: ${date}. Under Article 170 of Algeria's 2027 Finance Law, a vehicle that met the age condition when shipped directly to Algeria may qualify for a tolerance of up to six months, with a 3% surcharge per month or fraction. Shipment date and customs assessment determine eligibility; confirm with Algerian Customs.`;
}

function addResultLine(parent, label, value, emphasis = false) {
  const row = document.createElement("div");
  row.style.display = "flex";
  row.style.justifyContent = "space-between";
  row.style.gap = "16px";
  row.style.padding = "5px 0";

  const name = document.createElement("span");
  name.textContent = label;

  const amount = document.createElement(emphasis ? "strong" : "span");
  amount.textContent = value;

  row.append(name, amount);
  parent.appendChild(row);
}

function calculate() {
  updateCustomsUsd();
  const car = selectedVehicle();
  const result = $("result");

  if (!car) {
    result.textContent = "Select a vehicle from the catalogue.";
    return;
  }

  const fob = Number(car.fob_price_usd) || 0;
  const shipping = number("shipping");
  const insurance = number("insurance");
  const port = number("port");
  const broker = number("broker");
  const other = number("other");
  const customsFull = number("customs");
  const rate = number("exchange");

  if (!rate) {
    result.textContent = "Enter your USD/DZD exchange rate.";
    return;
  }

  if (!fob) {
    result.textContent = "The selected vehicle has no valid FOB price.";
    return;
  }

  const reduction = personalReduction(car);
  const customsDiscount = customsFull * reduction;
  const customsPayable = customsFull - customsDiscount;

  const foreignUSD = fob + shipping + insurance;
  const localDZD = port + broker + other;
  const totalDZD = foreignUSD * rate + localDZD + customsPayable;
  const totalUSD = totalDZD / rate;

  result.replaceChildren();

  const heading = document.createElement("h3");
  heading.textContent = "Personal import estimate";
  result.appendChild(heading);

  const vehicle = document.createElement("p");
  vehicle.textContent =
    `${car.brand || ""} ${car.model || ""} · ${car.listing_id}`;
  result.appendChild(vehicle);

  const lines = [
    ["Vehicle FOB", fob],
    ["Shipping", shipping],
    ["Insurance", insurance],
    ["Port / handling", port],
    ["Broker / clearance", broker],
    ["Other expenses", other],
    ["Customs before reduction", customsFull],
    [`Personal-import reduction (${(reduction * 100).toFixed(0)}%)`, -customsDiscount],
    ["Customs payable", customsPayable]
  ];

  lines.forEach(([label, value]) => {
    const local = !["Vehicle FOB", "Shipping", "Insurance"].includes(label);
    const customsLine = label.toLowerCase().includes("customs") || label.startsWith("Personal-import");
    const display = money(value, local ? "DZD" : "USD") +
      (customsLine ? ` (${money(value / rate)} equivalent)` : "");
    addResultLine(result, label, display);
  });

  const warnings = [ageWarning(car)];
  if (!customsFull) warnings.push("Customs amount missing: the total EXCLUDES customs duties and taxes.");
  warnings.forEach(text => {
    const p = document.createElement("p");
    p.className = "notice";
    p.textContent = text;
    result.appendChild(p);
  });

  const separator = document.createElement("hr");
  result.appendChild(separator);

  addResultLine(result, "Total estimated cost (USD)", money(totalUSD), true);
  addResultLine(result, "Total estimated cost (DZD)", money(totalDZD, "DZD"), true);

  const rateInfo = document.createElement("p");
  rateInfo.textContent =
    `Exchange rate: 1 USD = ${rate.toLocaleString("en-US")} DZD · ` +
    `${$("rateDate").value || "Date not entered"}`;
  result.appendChild(rateInfo);

  const source = document.createElement("p");
  source.textContent = `Rate source: ${$("rateSource").value || "User supplied"}`;
  result.appendChild(source);

  const note = document.createElement("small");
  const engineMissing =
    $("personalEligible").value === "yes" &&
    !(Number(car.engine_capacity_cc) > 0);

  note.textContent =
    `Customs amount entered by the user: ${money(customsFull, "DZD")} before any eligible reduction. ` +
    (engineMissing
      ? "Engine capacity is unavailable, so no personal-import reduction was applied. "
      : "Any personal-import reduction is estimated automatically from the selected vehicle's engine capacity. ") +
    "This calculator does not independently determine customs duties or verify legal eligibility. Confirm the final assessment with Algerian Customs.";
  result.appendChild(note);
}

function updateVehicle() {
  const car = selectedVehicle();
  if (!car) return;

  $("vehicleInfo").textContent =
    `${car.brand || ""} ${car.model || ""} · ${car.listing_id} · ` +
    `Fuel: ${car.fuel || "Unknown"} · Body: ${car.body_type || "Unknown"} · ` +
    `Engine capacity: ${car.engine_capacity_cc ? Number(car.engine_capacity_cc).toLocaleString() + " cc" : "Not available"} · ` +
    `FOB ${money(Number(car.fob_price_usd) || 0)} · ` +
    `Registration: ${car.registration_date || "Unknown"} · ` +
    `Model year: ${car.model_year || "Unknown"}`;

  calculate();
}

async function init() {
  try {
    const response = await fetch("data/vehicles.json", { cache: "no-store" });

    if (!response.ok) {
      throw new Error("Vehicle catalogue could not be loaded.");
    }

    const data = await response.json();
    vehicles = Array.isArray(data.vehicles) ? data.vehicles : [];

    if (!vehicles.length) {
      throw new Error("No vehicles are currently published.");
    }

    const select = $("vehicle");
    select.replaceChildren();

    vehicles.forEach(v => {
      const option = document.createElement("option");
      option.value = String(v.listing_id);
      option.textContent =
        `${v.brand || ""} ${v.model || ""} — ` +
        `${money(Number(v.fob_price_usd) || 0)} (${v.listing_id})`;
      select.appendChild(option);
    });

    const wanted = new URLSearchParams(location.search).get("car");
    if (vehicles.some(v => String(v.listing_id) === wanted)) select.value = wanted;
    updateVehicle();
  } catch (error) {
    $("vehicleInfo").textContent = error.message;
    $("vehicle").replaceChildren();

    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Catalogue unavailable";
    $("vehicle").appendChild(option);
  }
}

$("vehicle").addEventListener("change", () => {
  $("customs").value = "0";
  $("personalEligible").value = "no";
  updateVehicle();
});

[
  "exchange", "rateDate", "rateSource",
  "shipping", "insurance", "port", "broker", "other",
  "customs", "personalEligible"
].forEach(id => {
  $(id).addEventListener("input", calculate);
  $(id).addEventListener("change", calculate);
});

init();
