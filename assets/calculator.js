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

function personalReduction() {
  if ($("personalEligible").value !== "yes") return 0;

  const cc = number("engine");
  if (!cc) return 0;

  return cc <= 1800 ? 0.50 : 0.20;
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
    result.textContent = "Enter a valid parallel-market exchange rate.";
    return;
  }

  if (!fob) {
    result.textContent = "The selected vehicle has no valid FOB price.";
    return;
  }

  const reduction = personalReduction();
  const customsDiscount = customsFull * reduction;
  const customsPayable = customsFull - customsDiscount;

  const beforeCustoms = fob + shipping + insurance + port + broker + other;
  const totalUSD = beforeCustoms + customsPayable;
  const totalDZD = totalUSD * rate;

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
    addResultLine(result, label, money(value));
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
  note.textContent =
    `Customs amount entered by the user: ${money(customsFull)} before any eligible reduction. ` +
    "This calculator does not independently determine customs duties or verify legal eligibility. Confirm the final assessment with Algerian Customs.";
  result.appendChild(note);
}

function updateVehicle() {
  const car = selectedVehicle();
  if (!car) return;

  $("vehicleInfo").textContent =
    `${car.brand || ""} ${car.model || ""} · ${car.listing_id} · ` +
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

$("vehicle").addEventListener("change", updateVehicle);

[
  "fuel", "engine", "exchange", "rateDate", "rateSource",
  "shipping", "insurance", "port", "broker", "other",
  "customs", "personalEligible"
].forEach(id => {
  $(id).addEventListener("input", calculate);
  $(id).addEventListener("change", calculate);
});

init();
