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
  assert.equal(s.players[0].cash, 13900);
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
  assert.equal(s.players[0].earned, 132);
});
test("events, taxes, salary", () => {
  let s = start();
  s.decks.Chance = [["Test", 900]];
  s = move(
    s,
    0,
    { type: "roll" },
    (() => {
      let i = 0;
      return () => i++;
    })(),
  );
  assert.equal(s.players[0].cash, 15900);
  s = go(s, "end");
  s.players[1].pos = 35;
  s = move(s, 1, { type: "roll" }, () => 0);
  assert.equal(s.players[1].cash, 17000);
  s = start();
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
  for (let i of [1, 2, 4]) s.deeds[i].owner = 0;
  assert.equal(rent(s, board[1]), 240);
  for (let k = 0; k < 5; k++)
    for (let i of [1, 2, 4]) s = go(s, "build", { i });
  assert.equal(rent(s, board[1]), 3000);
  assert.throws(() => go(s, "mortgage", { i: 2 }));
  for (let k = 0; k < 5; k++) for (let i of [1, 2, 4]) s = go(s, "sell", { i });
  s = go(s, "mortgage", { i: 1 });
  assert.equal(rent(s, board[1]), 0);
  s = go(s, "release", { i: 1 });
  assert.equal(rent(s, board[1]), 240);
});
test("bankruptcy ends game", () => {
  let s = start();
  s.players[0].cash = 10;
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
test("controlled draws and jail recovery", () => {
  const cases = [
    [0, "start", 0],
    [0, "jail", 9],
    [0, -2, 1],
    [-700, null, 3],
  ];
  for (const [amount, goTo, pos] of cases) {
    let s = start();
    s.decks.Chance = [["Controlled draw", amount, goTo]];
    let n = 0;
    s = move(s, 0, { type: "roll" }, () => n++);
    assert.equal(s.players[0].pos, pos);
    assert.equal(
      s.players[0].cash,
      15000 + amount + (goTo === "start" ? 2000 : 0),
    );
  }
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
  s.deeds[1].owner = 0;
  s = move(s, 0, { type: "roll" }, () => 2);
  assert.throws(() => go(s, "bankrupt"));
  s = go(s, "mortgage", { i: 1 });
  assert.equal(s.phase, "end");
  assert.equal(s.players[0].cash, 200);
});
