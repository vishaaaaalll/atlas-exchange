import { board, rules, events } from "./atlas.mjs";
function check(ok, msg = "Invalid move") {
  if (!ok) throw Error(msg);
}
function random(n) {
  let x;
  do {
    x = crypto.getRandomValues(new Uint32Array(1))[0];
  } while (x >= 4294967296 - (4294967296 % n));
  return x % n;
}
export function create() {
  return {
    v: 0,
    players: [],
    host: 0,
    turn: 0,
    phase: "lobby",
    config: { ...rules },
    deeds: board.map(() => ({ owner: -1, level: 0, mort: false })),
    dice: [1, 1],
    rolls: 0,
    turns: 1,
    streak: 0,
    log: [],
    chat: [],
    at: Date.now(),
    edition: 2,
    out: [],
  };
}
export function join(s, name, color, bot = false) {
  check(s.phase === "lobby" && s.players.length < 6, "Lobby closed or full");
  check(
    typeof name === "string" &&
      name.trim().length > 0 &&
      name.length <= 18 &&
      Number.isInteger(color) &&
      color >= 0 &&
      color < 6,
  );
  check(
    !s.players.some(
      (p) =>
        p.color === color || p.name.toLowerCase() === name.trim().toLowerCase(),
    ),
    "Name or token taken",
  );
  s.players.push({
    name: name.trim(),
    color,
    bot,
    ready: bot || !s.players.length,
    pos: 0,
    cash: 0,
    jail: 0,
    out: false,
    earned: 0,
    best: 0,
    laps: 0,
    passport: true,
  });
  s.v++;
}
export const owned = (s, id) =>
  board.filter((t) => t.price && s.deeds[t.i].owner === id);
const group = (t) => board.filter((x) => x.group === t.group);
export const complete = (s, t) =>
  t.price &&
  s.deeds[t.i].owner >= 0 &&
  group(t).every(
    (x) => s.deeds[x.i].owner === s.deeds[t.i].owner && !s.deeds[x.i].mort,
  );
export function rent(s, t) {
  const d = s.deeds[t.i];
  return d.mort ? 0 : t.rents[d.level] * (!d.level && complete(s, t) ? 2 : 1);
}
export const worth = (s, id) =>
  s.players[id].cash +
  owned(s, id).reduce(
    (a, t) =>
      a +
      t.price * (s.deeds[t.i].mort ? 0.5 : 1) +
      s.deeds[t.i].level * t.build,
    0,
  );
export const actor = (s) =>
  s.debtors?.[0] ?? s.trade?.to ?? s.auction?.next ?? s.turn;
export function move(old, id, a, rand = random) {
  const s = structuredClone(old),
    P = s.players,
    D = s.deeds,
    p = P[id],
    c = s.config,
    k = a.type;
  check(p && typeof k === "string");
  const log = (m) => {
    s.log.unshift(m);
    s.log.length = Math.min(120, s.log.length);
  };
  function finish() {
    s.phase = "over";
    s.rank = P.map((_, i) => i)
      .filter((i) => !P[i].out)
      .sort((a, b) => worth(s, b) - worth(s, a))
      .concat([...s.out].reverse());
    log(P[s.rank[0]].name + " wins!");
  }
  function next() {
    s.card = null;
    s.streak = 0;
    s.extra = false;
    s.phase = "roll";
    s.turns++;
    do {
      s.turn = (s.turn + 1) % P.length;
    } while (P[s.turn].out);
    if (c.limit && s.turns > c.limit * P.length) finish();
    const round = Math.ceil(s.turns / P.length);
    if (!c.limit && round > c.duesAfter) {
      const charge = (round - c.duesAfter) * c.duesStep;
      const incoming = P[s.turn];
      incoming.cash -= charge;
      log(incoming.name + " · Market dues $" + charge);
      if (incoming.cash < 0) {
        s.phase = "debt";
        s.resume = "roll";
      }
    }
  }
  function pay(amount, to = -1) {
    p.cash -= amount;
    if (to >= 0) {
      let q = P[to];
      q.cash += amount;
      q.earned += amount;
      q.best = Math.max(q.best, amount);
    }
    log(
      p.name +
        (amount > 0 ? " paid " : " received ") +
        "$" +
        Math.abs(amount) +
        (to >= 0 ? " rent to " + P[to].name : ""),
    );
    if (p.cash < 0) {
      s.resume = s.phase;
      s.phase = "debt";
    }
  }
  function jail() {
    p.jail = 3;
    p.pos = 9;
    s.extra = false;
    s.streak = 0;
    log(p.name + " went to jail");
  }
  function travel(by) {
    if (p.pos + by >= 36) {
      p.laps++;
      pay(-c.salary);
    }
    p.pos = (p.pos + by + 36) % 36;
    const t = board[p.pos],
      d = D[p.pos];
    log(p.name + " landed on " + t.name);
    if (t.price) {
      if (d.owner < 0) s.phase = "buy";
      else if (d.owner !== id && !d.mort) pay(rent(s, t), d.owner);
    } else if (t.name.endsWith("Duty")) pay(c.tax);
    else if (Object.hasOwn(events, t.name)) {
      const [title, action, unit] = events[t.name][by];
      let value = 0,
        description = "";
      if (typeof action === "number") value = action;
      else if (action === "jail") {
        jail();
        description = "Sent to jail";
      } else if (action === "passport") {
        p.passport = false;
        description = "Passport surrendered";
      } else if (action === "repairs")
        value = -owned(s, id).reduce(
          (sum, x) => sum + (D[x.i].level === 5 ? 100 : 50 * D[x.i].level),
          0,
        );
      else {
        if (action === "party") p.pos = 18;
        const fee = unit * (action === "sites" ? owned(s, id).length : 1);
        const debtors = [];
        for (let i = 0; i < P.length; i++) {
          if (i === id || P[i].out) continue;
          P[i].cash -= fee;
          p.cash += fee;
          value += fee;
          if (fee) log(P[i].name + " paid $" + fee + " to " + p.name);
          if (P[i].cash < 0) debtors.push(i);
        }
        if (debtors.length) {
          s.debtors = debtors;
          s.resume = "end";
          s.phase = "debt";
        }
        description = "$" + fee + " each · +$" + value;
      }
      if (!description) {
        if (value) pay(-value);
        description = (value >= 0 ? "+" : "−") + "$" + Math.abs(value);
      }
      s.card = [t.name + " " + by, title, description];
      log(s.card.join(" · "));
    }
  }
  function settle() {
    if (s.debtors?.length) s.debtors.shift();
    if (!s.debtors?.length) s.phase = s.resume;
    s.at = Date.now();
  }
  if (k === "chat") {
    check(typeof a.text === "string" && a.text.trim() && a.text.length <= 160);
    s.chat.unshift([p.name, a.text]);
    s.chat = s.chat.slice(0, 50);
    return s;
  }
  if (s.phase === "lobby") {
    if (k === "ready") p.ready = !p.ready;
    else {
      check(id === s.host);
      if (k === "config") {
        check(
          [0, 60, 120].includes(a.timer) &&
            [0, 10, 20].includes(a.limit) &&
            typeof a.auctions === "boolean",
        );
        Object.assign(c, {
          timer: a.timer,
          limit: a.limit,
          auctions: a.auctions,
        });
      } else if (k === "bot") {
        let color = [0, 1, 2, 3, 4, 5].find(
          (i) => !P.some((q) => q.color === i),
        );
        join(s, "Pilot " + (color + 1), color, true);
      } else if (k === "remove") {
        check(Number.isInteger(a.id) && P[a.id] && a.id !== id);
        P.splice(a.id, 1);
        if (a.id < id) s.host--;
      } else {
        check(
          k === "start" &&
            P.length >= 2 &&
            P.every((q, i) => q.ready || i === id),
          "Need 2–6 ready players",
        );
        P.forEach((q) => (q.cash = c.cash));
        s.phase = "roll";
        log("Business opens · $" + c.cash + " each");
      }
    }
  } else {
    check(!p.out && s.phase !== "over");
    if (k === "cancel" && s.trade && id === s.trade.from) {
      s.trade = null;
      log("Offer withdrawn");
    } else {
      check(actor(s) === id, "Wait for your turn");
      if (s.trade || k === "offer") {
        const tr = s.trade;
        if (!tr) check(["roll", "end"].includes(s.phase));
        if (k === "reject" || k === "accept") {
          check(tr);
          if (k === "accept") {
            let q = P[tr.from];
            p.cash += tr.cash;
            q.cash -= tr.cash;
            for (let i of tr.give) D[i].owner = id;
            for (let i of tr.take) D[i].owner = tr.from;
            log(
              q.name +
                " traded with " +
                p.name +
                " · $" +
                tr.cash +
                " · " +
                [...tr.give, ...tr.take].map((i) => board[i].name).join(", "),
            );
          } else log("Offer declined");
          s.trade = null;
        } else {
          let { give, take, cash, to } = a;
          check(
            k === "offer" &&
              Number.isInteger(to) &&
              P[to] &&
              !P[to].out &&
              to !== id &&
              (!tr || to === tr.from),
          );
          check(
            Number.isSafeInteger(cash) && cash <= p.cash && -cash <= P[to].cash,
            "Insufficient cash",
          );
          for (const [list, owner] of [
            [give, id],
            [take, to],
          ])
            check(
              Array.isArray(list) &&
                list.length <= 24 &&
                new Set(list).size === list.length &&
                list.every(
                  (i) =>
                    Number.isInteger(i) &&
                    D[i]?.owner === owner &&
                    group(board[i]).every((x) => !D[x.i].level),
                ),
              "Sell buildings first",
            );
          check(give.length + take.length || cash);
          s.trade = { give, take, cash, to, from: id };
          log(p.name + " made an offer to " + P[to].name);
        }
      } else if (s.auction) {
        const b = s.auction;
        if (k === "bid") {
          check(
            Number.isSafeInteger(a.amount) &&
              a.amount >= b.high + c.step &&
              p.cash >= a.amount,
          );
          b.high = a.amount;
          b.winner = id;
          log(p.name + " bid $" + a.amount);
        } else {
          check(k === "pass");
          b.active = b.active.filter((i) => i !== id);
        }
        let i = id;
        for (let j = 0; j < P.length; j++) {
          i = (i + 1) % P.length;
          if (b.active.includes(i) && i !== b.winner) break;
        }
        if (!b.active.some((i) => i !== b.winner)) {
          if (b.winner >= 0) {
            P[b.winner].cash -= b.high;
            D[b.tile].owner = b.winner;
            log(
              P[b.winner].name + " won " + board[b.tile].name + " · $" + b.high,
            );
          }
          s.auction = null;
          s.phase = "end";
        } else b.next = i;
      } else if (["build", "sell", "mortgage", "release"].includes(k)) {
        let t = board[a.i],
          d = D[a.i];
        check(Number.isInteger(a.i) && d?.owner === id);
        const levels = group(t).map((x) => D[x.i].level);
        let amount = 0;
        if (k === "build") {
          check(
            complete(s, t) && d.level < 5 && d.level === Math.min(...levels),
            "Complete the set and build evenly",
          );
          amount = t.build;
          d.level++;
        }
        if (k === "sell") {
          check(
            d.level && d.level === Math.max(...levels),
            "Sell highest level first",
          );
          amount = -t.build / 2;
          d.level--;
        }
        if (k === "mortgage") {
          check(!d.mort && !Math.max(...levels), "Sell buildings first");
          amount = -t.price / 2;
          d.mort = true;
        }
        if (k === "release") {
          check(d.mort);
          amount = Math.round(t.price * 0.55);
          d.mort = false;
        }
        check(amount < 0 || p.cash >= amount, "Insufficient funds");
        p.cash -= amount;
        log(p.name + " · " + k + " · " + t.name + " · $" + Math.abs(amount));
        if (s.phase === "debt" && p.cash >= 0) settle();
      } else if (k === "bankrupt") {
        check(
          s.phase === "debt" &&
            owned(s, id).reduce(
              (v, t) =>
                v +
                (D[t.i].mort ? 0 : t.price / 2 + (D[t.i].level * t.build) / 2),
              p.cash,
            ) < 0,
          "You can still raise cash",
        );
        owned(s, id).forEach(
          (t) => (D[t.i] = { owner: -1, level: 0, mort: false }),
        );
        p.out = true;
        p.cash = 0;
        s.out.push(id);
        log(p.name + " went bankrupt");
        if (P.length - s.out.length === 1) {
          s.debtors = [];
          finish();
        } else if (s.debtors?.length) settle();
        else next();
      } else if (s.phase === "buy") {
        let t = board[p.pos];
        s.phase = "end";
        if (k === "buy") {
          check(p.cash >= t.price, "Insufficient funds");
          D[p.pos].owner = id;
          pay(t.price);
          log(p.name + " bought " + t.name);
        } else {
          check(k === "decline");
          if (c.auctions) {
            s.phase = "auction";
            s.auction = {
              tile: p.pos,
              next: id,
              active: P.map((_, i) => i).filter((i) => !P[i].out),
              high: 0,
              winner: -1,
            };
          }
        }
      } else if (s.phase === "roll") {
        if (k === "bail") {
          check(p.jail && p.cash >= c.bail);
          p.jail = 0;
          pay(c.bail);
        } else {
          check(k === "roll");
          s.phase = "end";
          s.card = null;
          let x = rand(6) + 1,
            y = rand(6) + 1;
          s.dice = [x, y];
          s.rolls++;
          s.extra = x === y && !p.jail;
          s.streak = s.extra ? s.streak + 1 : 0;
          log(p.name + " rolled " + x + " + " + y);
          if (s.streak === 3) jail();
          else if (p.jail && x !== y) {
            p.jail--;
            if (!p.jail) pay(c.bail);
          } else {
            p.jail = 0;
            travel(x + y);
          }
        }
      } else {
        check(s.phase === "end" && k === "end");
        if (s.extra) {
          s.extra = false;
          s.phase = "roll";
        } else next();
      }
    }
  }
  s.v++;
  if (!["build", "sell", "mortgage", "release", "bail"].includes(k))
    s.at = Date.now();
  return s;
}
export function auto(s) {
  const id = actor(s),
    p = s.players[id],
    b = s.auction;
  if (s.trade) {
    const tr = s.trade;
    const value = (xs) =>
      xs.reduce((v, i) => v + board[i].price * (s.deeds[i].mort ? 0.45 : 1), 0);
    return {
      type:
        p.bot &&
        value(tr.give) + tr.cash >= value(tr.take) * 1.15 &&
        p.cash + tr.cash >= 500
          ? "accept"
          : "reject",
    };
  }
  if (b)
    return b.high + s.config.step <= Math.min(board[b.tile].price, p.cash - 500)
      ? { type: "bid", amount: b.high + s.config.step }
      : { type: "pass" };
  if (s.phase === "buy")
    return { type: p.cash >= board[p.pos].price + 500 ? "buy" : "decline" };
  if (s.phase === "debt") {
    const t = owned(s, id)
      .filter((t) => !s.deeds[t.i].mort)
      .sort((a, b) => s.deeds[b.i].level - s.deeds[a.i].level)[0];
    return t
      ? { type: s.deeds[t.i].level ? "sell" : "mortgage", i: t.i }
      : { type: "bankrupt" };
  }
  if (s.phase === "end") {
    const t = owned(s, id).find(
      (t) =>
        complete(s, t) &&
        p.cash > t.build + 1500 &&
        s.deeds[t.i].level < 5 &&
        group(t).every((x) => s.deeds[x.i].level >= s.deeds[t.i].level),
    );
    if (t) return { type: "build", i: t.i };
  }
  return { type: s.phase };
}
