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
  salary: 1500,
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
// In travel order. Null price means a non-deed. A fourth field flags
// a house value for a price that is absent from the photograph.
/** @type {Array<[string,number?,number?,boolean?]>} */
const spaces = [
  ["Start"],
  ["Singapore", 5000, 0],
  ["Malaysia", 5500, 0],
  ["Railways", 9000, 6],
  ["China", 5500, 0],
  ["Petroleum", 5500, 7],
  ["Saudi Arabia", 5500, 1],
  ["Chance"],
  ["India", 3500, 1],
  ["Jail"],
  ["Australia", 3500, 1],
  ["UNO"],
  ["Hongkong", 2000, 2],
  ["Mexico", 3000, 2, true],
  ["Roadways", 3500, 6],
  ["Travelling Duty"],
  ["USA", 5000, 2, true],
  ["Japan", 4500, 3, true],
  ["Party House"],
  ["Italy", 3500, 3, true],
  ["Chance"],
  ["Brazil", 3000, 3, true],
  ["Switzerland", 4500, 4, true],
  ["Custom Duty"],
  ["Airways", 8500, 6, true],
  ["Germany", 4000, 4, true],
  ["Canada", 4000, 4, true],
  ["Resort"],
  ["Egypt", 3000, 5, true],
  ["Satellite", 2000, 7],
  ["Iran", 3000, 5, true],
  ["France", 2000, 5],
  ["UNO"],
  ["Waterways", 9500, 6],
  ["Iraq", 5000, 8],
  ["England", 2000, 8],
];
groups.push("#52bdcf");
export const board = spaces.map(([name, price, group, assumed], i) => {
  if (!price) return { name, i, price: 0 };
  return {
    i,
    name,
    price,
    group,
    assumed: !!assumed,
    country: group === 6 ? "Transport" : group === 7 ? "Utility" : "Property",
    build: price <= 3000 ? 500 : price <= 5000 ? 1000 : 1500,
    rents: [0.12, 0.5, 1, 1.6, 2.3, 3].map((n) => Math.round(price * n)),
  };
});
// [description, bank transfer or operation, amount per opponent]
export const events = {
  UNO: {
    2: ["Anniversary", "collect", 500],
    3: ["Go to Jail", "jail"],
    4: ["Beauty contest", 2500],
    5: ["School and medical fees", -2500],
    6: ["Income tax refund", 2000],
    7: ["Submit your passport", "passport"],
    8: ["Go to Party House", "party", 200],
    9: ["General repairs", "repairs"],
    10: ["Interest on shares", 1500],
    11: ["Insurance premium", -1500],
    12: ["Sale of stocks", 3000],
  },
  Chance: {
    2: ["Share market loss", -2000],
    3: ["Lottery prize", 2500],
    4: ["Driving fine", -1000],
    5: ["Crossword prize", 1000],
    6: ["House repair", -1500],
    7: ["Rent for all your sites", "sites", 100],
    8: ["Warehouse fire", -3000],
    9: ["Jackpot", 2000],
    10: ["Go to Jail", "jail"],
    11: ["Export prize", 1500],
    12: ["Car repair", -200],
  },
};
export const special = {
  Start: "Collect $1,500 when you pass Start.",
  Jail: "Visiting is free. If sent here, pay $500 or try for doubles.",
  "Travelling Duty": "Pay $1,200 · house rule",
  "Custom Duty": "Pay $1,200 · house rule",
  Resort: "Rest here for free · house rule",
  "Party House":
    "Rest here for free. Arriving via UNO 8 earns $200 from each opponent.",
  UNO: "Use the total that brought you here. Even totals earn rewards, odd totals bring penalties.",
  Chance:
    "Use the total that brought you here. Odd totals earn rewards, even totals bring penalties.",
};
export const eventText = ([title, effect, unit]) =>
  title +
  " · " +
  (typeof effect === "number"
    ? (effect > 0 ? "+" : "−") + "$" + Math.abs(effect)
    : effect === "sites"
      ? "$100 per site from each player"
      : unit
        ? "$" + unit + " from each player"
        : effect === "repairs"
          ? "$50 per house, $100 per hotel"
          : effect === "jail"
            ? "Move to jail"
            : "Hand in passport");
