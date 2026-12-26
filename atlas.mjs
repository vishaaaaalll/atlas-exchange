export const groups = [
  "#f28a42",
  "#00b8a6",
  "#ee598c",
  "#339feb",
  "#a37bf2",
  "#ef5350",
  "#efb920",
  "#37ba69",
];
export const colors = [
  "#f54e4d",
  "#11bdb1",
  "#ffbd28",
  "#ab74ff",
  "#42a1ff",
  "#eb69ab",
];
export const rules = {
  cash: 15000,
  salary: 2000,
  bail: 500,
  tax: 1200,
  bonus: 800,
  step: 100,
  auctions: true,
  timer: 0,
  limit: 0,
  duesAfter: 25,
  duesStep: 50,
};
const places = [
  "Cairo|Egypt",
  "Cape Town|South Africa",
  "Nairobi|Kenya",
  "Agra|India",
  "Bangkok|Thailand",
  "Singapore|Singapore",
  "Beijing|China",
  "Tokyo|Japan",
  "Seoul|South Korea",
  "Sydney|Australia",
  "Auckland|New Zealand",
  "Honolulu|USA",
  "Rio|Brazil",
  "B. Aires|Argentina",
  "Cusco|Peru",
  "New York|USA",
  "Toronto|Canada",
  "San Fran|USA",
  "London|UK",
  "Paris|France",
  "Rome|Italy",
  "Dubai|UAE",
  "Istanbul|Türkiye",
  "Athens|Greece",
];
const specials = {
  0: "Start",
  3: "Chance",
  6: "Tax",
  9: "Jail",
  12: "World",
  15: "Chance",
  18: "Holiday",
  21: "Tax",
  24: "World",
  27: "To jail",
  30: "Chance",
  33: "World",
};
let n = 0;
export const board = Array.from({ length: 36 }, (_, i) => {
  if (specials[i]) return { i, name: specials[i], price: 0 };
  const art = n++,
    group = Math.floor(art / 3),
    [name, country] = places[art].split("|");
  const price = 1000 + group * 400 + (art % 3) * 100,
    build = 500 + Math.floor(group / 2) * 500;
  return {
    i,
    name,
    country,
    art,
    group,
    price,
    build,
    rents: [0.12, 0.5, 1, 1.6, 2.3, 3].map((f) => Math.round(price * f)),
  };
});
export const decks = {
  Chance: [
    ["Tailwind", 0, 3],
    ["Flight delay", 0, -2],
    ["Export licence", 900],
    ["Customs fine", -700],
    ["Direct flight", 0, "start"],
    ["Passport violation", 0, "jail"],
    ["Cargo insurance", -500],
    ["Trade fair", 1200],
  ],
  World: [
    ["Port dividend", 1000],
    ["Travel grant", 600],
    ["Currency loss", -800],
    ["World summit", 0, "start"],
    ["Maintenance", -400],
    ["New investor", 1500],
    ["Airport transfer", 0, 2],
    ["Storm damage", -1000],
  ],
};
