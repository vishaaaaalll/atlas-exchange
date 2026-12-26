import assert from "node:assert/strict";
async function client(room, name, color, token) {
  const ws = new WebSocket("ws://127.0.0.1:8787/" + room);
  const queue = [];
  ws.onmessage = (e) => queue.push(JSON.parse(e.data));
  ws.onopen = () =>
    ws.send(JSON.stringify({ type: "hello", name, color, token }));
  async function read(check) {
    for (let i = 0; i < 350; i++) {
      while (queue.length) {
        let x = queue.shift();
        if (check(x)) return x;
      }
      await new Promise((r) => setTimeout(r, 20));
    }
    throw Error("Timed out " + name + " " + check);
  }
  return { ws, read, send: (type, v) => ws.send(JSON.stringify({ type, v })) };
}
let a = await client("new", "Alpha", 0);
let { token, room } = await a.read((x) => x.token);
let b = await client(room, "Beta", 1);
let d = await b.read((x) => x.game);
assert(!JSON.stringify(d).includes(token) && !d.game.decks);
b.send("ready", d.game.v);
d = await a.read((x) => x.game.players[1]?.ready);
a.send("start", d.game.v);
d = await b.read((x) => x.game.phase === "roll");
b.send("roll", d.game.v);
assert.match((await b.read((x) => x.error)).error, /turn/);
a.send("roll", d.game.v);
a.send("roll", d.game.v);
assert.match((await a.read((x) => x.error)).error, /processed/);
let played = await b.read((x) => x.game.rolls === 1);
a.ws.close();
d = await b.read((x) => x.game.host === 1);
assert(!d.online[0] && !JSON.stringify(d).includes(token));
let late = await client(room, "Late", 2);
assert.match((await late.read((x) => x.error)).error, /closed/);
let back = await client(room, "", 0, token);
let resumed = await back.read((x) => x.game);
assert.equal(resumed.id, 0);
assert.deepEqual(resumed.game.players, played.game.players);
assert.equal(resumed.game.rolls, 1);
for (let c of [b, back, late]) c.ws.close();
console.log(
  "PASS: private projections, turn guard, replay, migration, closed lobby, resume",
);
