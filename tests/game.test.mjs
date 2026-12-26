import test from "node:test";
import assert from "node:assert/strict";
import { create, join, move, auto, actor, rent, worth } from "../engine.mjs";
import { board } from "../atlas.mjs";
function start(n = 2) {
  let s = create();
  for (let i = 0; i < n; i++) join(s, "Seat " + i, i, true);
  return move(s, 0, { type: "start" });
}
const go = (s, type, extra = {}) => move(s, actor(s), { type, ...extra });
test("complete games", () => {
  for (let n = 2; n <= 6; n++) {
    let s = start(n);
    s.config.limit = 20;
    for (let k = 0; k < 5000 && s.phase !== "over"; k++)
      s = move(s, actor(s), auto(s));
    assert.equal(s.rank.length, n);
    console.log(n, "players", s.rolls, "rolls", worth(s, s.rank[0]));
  }
});
test("out of turn, purchase, replay, rent, doubles and jail", () => {
  let s = start();
  assert.throws(() => move(s, 1, { type: "roll" }));
  s = move(s, 0, { type: "roll" }, () => 0);
  s = go(s, "buy");
  assert.equal(s.players[0].cash, 9500);
  assert.throws(() => go(s, "buy"));
  s = go(s, "end");
  assert.equal(s.turn, 0);
  s = move(s, 0, { type: "roll" }, () => 0);
  s = go(s, "buy");
  s = go(s, "end");
  s = move(s, 0, { type: "roll" }, () => 0);
  assert.equal(s.players[0].jail, 3);
  s = go(s, "end");
  s = move(s, 1, { type: "roll" }, () => 0);
  assert.equal(s.players[0].earned, 660);
});
test("salary and duty", () => {
  let s = start();
  s.players[0].pos = 35;
  s = move(s, 0, { type: "roll" }, () => 0);
  assert.equal(s.players[0].cash, 16500);
  s = start();
  s.players[0].pos = 9;
  s = move(s, 0, { type: "roll" }, () => 2);
  assert.equal(s.players[0].cash, 13800);
});
test("auction, offer, counter and atomic acceptance", () => {
  let s = move(start(), 0, { type: "roll" }, () => 0);
  s = go(s, "decline");
  s = go(s, "bid", { amount: 500 });
  assert.throws(() => go(s, "bid", { amount: 1e8 }));
  s = go(s, "bid", { amount: 600 });
  s = go(s, "pass");
  assert.equal(s.deeds[2].owner, 1);
  assert.throws(() =>
    go(s, "offer", { to: 1, cash: -20000, give: [], take: [2] }),
  );
  s = go(s, "offer", { to: 1, cash: 800, give: [], take: [2] });
  s = go(s, "offer", { to: 0, cash: -900, give: [2], take: [] });
  s = go(s, "accept");
  assert.equal(s.deeds[2].owner, 0);
  assert.equal(s.players[1].cash, 15300);
});
test("even building, hotel, resale, mortgage and release", () => {
  let s = start();
  s.players[0].cash = 20000;
  for (let i of [1, 2, 4]) s.deeds[i].owner = 0;
  assert.equal(rent(s, board[1]), 1200);
  for (let k = 0; k < 5; k++)
    for (let i of [1, 2, 4]) s = go(s, "build", { i });
  assert.equal(rent(s, board[1]), 15000);
  assert.throws(() => go(s, "mortgage", { i: 2 }));
  for (let k = 0; k < 5; k++) for (let i of [1, 2, 4]) s = go(s, "sell", { i });
  s = go(s, "mortgage", { i: 1 });
  assert.equal(rent(s, board[1]), 0);
  s = go(s, "release", { i: 1 });
  assert.equal(rent(s, board[1]), 1200);
});
test("bankruptcy ends game", () => {
  let s = start();
  s.players[0].cash = 10;
  s.players[0].pos = 9;
  s = move(s, 0, { type: "roll" }, () => 2);
  s = go(s, "bankrupt");
  assert.deepEqual(s.rank, [1, 0]);
});
test("last player standing at every table size", () => {
  for (let n = 2; n <= 6; n++) {
    let s = start(n);
    for (let i = 0; i < 9000 && s.phase !== "over"; i++)
      s = move(s, actor(s), auto(s));
    assert.equal(s.out.length, n - 1);
    assert.equal(s.rank.length, n);
    console.log(n, "seats", s.turns, "turns", s.rank[0], "won");
  }
});
function land(site, total, s = start(3)) {
  const x = Math.min(6, total - 1),
    dice = [x, total - x];
  s.players[0].pos = site - total;
  return move(s, 0, { type: "roll" }, () => dice.shift() - 1);
}
test("both printed dice tables, totals 2 to 12", () => {
  const amounts = {
    32: [1000, 0, 2500, -2500, 2000, 0, 400, 0, 1500, -1500, 3000],
    20: [-2000, 2500, -1000, 1000, -1500, 0, -3000, 2000, 0, 1500, -200],
  };
  for (const site of [32, 20])
    for (let n = 2; n <= 12; n++) {
      const s = land(site, n);
      assert.equal(s.players[0].cash, 15000 + amounts[site][n - 2]);
      if ((site === 32 && n === 3) || (site === 20 && n === 10))
        assert.equal(s.players[0].jail, 3);
      if (site === 32 && n === 7) assert.equal(s.players[0].passport, false);
      if (site === 32 && n === 8) assert.equal(s.players[0].pos, 18);
    }
});
test("repairs, site rent and group insolvency", () => {
  let s = start(3);
  s.deeds[1] = { owner: 0, level: 5, mort: false };
  s.deeds[2] = { owner: 0, level: 3, mort: false };
  assert.equal(land(11, 9, s).players[0].cash, 14750);
  s.players[1].cash = 50;
  s.players[2].cash = 70;
  s = land(7, 7, s);
  assert.equal(s.players[0].cash, 15400);
  assert.equal(actor(s), 1);
  s = go(s, "bankrupt");
  assert.equal(actor(s), 2);
  s = go(s, "bankrupt");
  assert.equal(s.rank[0], 0);
});
test("jail recovery", () => {
  let s = start();
  s.players[0].jail = 3;
  s.players[0].pos = 9;
  s = move(s, 0, { type: "roll" }, () => 0);
  assert.equal(s.players[0].pos, 11);
  assert(!s.extra);
});
test("debt can be cleared by liquidation, no premature elimination", () => {
  let s = start();
  s.players[0].cash = 900;
  s.players[0].pos = 9;
  s.deeds[1].owner = 0;
  s = move(s, 0, { type: "roll" }, () => 2);
  assert.throws(() => go(s, "bankrupt"));
  s = go(s, "mortgage", { i: 1 });
  assert.equal(s.phase, "end");
  assert.equal(s.players[0].cash, 2200);
});
