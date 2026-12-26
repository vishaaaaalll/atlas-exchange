import { create, join, move, actor, auto } from "./engine.mjs";
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (v) => alphabet[v % 32],
  ).join("");
export default {
  fetch(req, env) {
    const path = new URL(req.url).pathname.slice(1);
    if (
      req.headers.get("Upgrade") !== "websocket" ||
      !/^([A-Z2-9]{8}|new)$/.test(path)
    )
      return new Response("Atlas Exchange · WebSocket endpoint", {
        status: 400,
      });
    const origin = req.headers.get("Origin");
    if (
      (env.ORIGIN && origin !== env.ORIGIN) ||
      (env.ASSETS && origin !== new URL(req.url).origin)
    )
      return new Response("Forbidden", { status: 403 });
    const key = path === "new" ? code() : path;
    return env.ROOMS.get(env.ROOMS.idFromName(key)).fetch(req, {
      headers: { Upgrade: "websocket", "X-Room": key },
    });
  },
};
export class Room {
  constructor(ctx) {
    this.ctx = ctx;
    ctx.blockConcurrencyWhile(async () => {
      this.data = await ctx.storage.get("game");
    });
  }
  fetch(req) {
    const [client, ws] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({
      key: req.headers.get("X-Room"),
      create: new URL(req.url).pathname === "/new",
    });
    return new Response(null, { status: 101, webSocket: client });
  }
  sockets() {
    return this.ctx.getWebSockets().filter((w) => w.readyState === 1);
  }
  online(d) {
    let keys = this.sockets().map((w) => w.deserializeAttachment().token);
    return d.s.players.map((p, i) => p.bot || keys.includes(d.keys[i]));
  }
  broadcast() {
    const d = this.data;
    if (!d) return;
    let online = this.online(d);
    const live = this.sockets().map((w) => w.deserializeAttachment());
    const voice = d.keys.map((key) =>
      live.some((m) => m.token === key && m.voice === 1)
        ? 1
        : live.some((m) => m.token === key && m.voice === 2)
          ? 2
          : 0,
    );

    const { decks, ...game } = d.s;
    for (const ws of this.sockets()) {
      let id = d.keys.indexOf(ws.deserializeAttachment().token);
      if (id < 0) continue;
      try {
        ws.send(
          JSON.stringify({
            game,
            id,
            online,
            voice,
            room: d.room,
            offline: d.keys.map((k) => d.offline[k] || 0),
            now: Date.now(),
          }),
        );
      } catch {}
    }
  }
  save(d) {
    this.data = d;
    this.ctx.storage.put("game", d);
    this.ctx.storage.setAlarm(Date.now() + 7 * 86400000);
    this.broadcast();
  }
  webSocketMessage(ws, msg) {
    try {
      let meta = ws.deserializeAttachment(),
        now = Date.now();
      if (msg instanceof ArrayBuffer) {
        const d = this.data;
        const id = d?.keys.indexOf(meta.token) ?? -1;
        if (id < 0 || meta.voice !== 1 || msg.byteLength !== 3200) return;
        if (now - (meta.audioStart || 0) >= 1000) {
          meta.audioStart = now;
          meta.frames = 0;
        }
        if (++meta.frames > 16) return;
        ws.serializeAttachment(meta);
        const packet = new Uint8Array(3202);
        packet[0] = id;
        packet.set(new Uint8Array(msg), 2);
        for (const peer of this.sockets()) {
          const target = peer.deserializeAttachment();
          if (
            target.voice &&
            target.token !== meta.token &&
            d.keys.includes(target.token)
          )
            try {
              peer.send(packet.buffer);
            } catch {}
        }
        return;
      }
      if (typeof msg !== "string" || msg.length > 2048)
        return ws.close(1008, "Size");
      if (now - (meta.start || 0) > 1000) {
        meta.start = now;
        meta.count = 0;
      }
      if (++meta.count > 18) return ws.close(1008, "Rate");
      ws.serializeAttachment(meta);
      const a = JSON.parse(msg);
      let d = structuredClone(this.data);
      if (!meta.token) {
        if (meta.create && !d)
          d = { s: create(), keys: [], room: meta.key, offline: {} };
        else if (!d || meta.create) throw Error("Room unavailable");
        if (!d.s.edition) {
          if (d.s.phase !== "lobby")
            throw Error("Previous edition match archived. Create a new room.");
          d.s.edition = 2;
          d.s.config.salary = 1500;
          d.s.players.forEach((p) => (p.passport = true));
        }
        if (a.type !== "hello") throw Error("Sign in first");
        let id = d.keys.indexOf(a.token);
        if (id < 0) {
          if (a.token) throw Error("Seat expired");
          join(d.s, a.name, a.color);
          meta.token = crypto.randomUUID();
          d.keys.push(meta.token);
        } else meta.token = a.token;
        delete d.offline[meta.token];
        ws.serializeAttachment(meta);
        ws.send(JSON.stringify({ token: meta.token, room: d.room }));
        if (!this.online(d)[d.s.host]) d.s.host = d.keys.indexOf(meta.token);
      } else {
        let id = d.keys.indexOf(meta.token);
        if (id < 0) throw Error("Seat expired");
        if (a.type === "voice") {
          if (![0, 1, 2].includes(a.mode)) throw Error("Invalid audio state");
          meta.voice = a.mode;
          ws.serializeAttachment(meta);
          this.broadcast();
          return;
        }
        if (a.type === "advance" && a.v !== d.s.v) return;
        if (a.v !== d.s.v && a.type !== "chat")
          throw Error("Move already processed or table changed");
        if (a.type === "advance") {
          let j = actor(d.s),
            since = d.offline[d.keys[j]],
            timer = d.s.config.timer;
          if (
            ["lobby", "over"].includes(d.s.phase) ||
            !(
              d.s.players[j].bot ||
              (since && now - since >= 60000) ||
              (timer && now - d.s.at >= timer * 1000)
            )
          )
            throw Error("Player still active");
          d.s = move(d.s, j, auto(d.s));
        } else {
          d.s = move(d.s, id, a);
          if (a.type === "bot") d.keys.push("bot-" + crypto.randomUUID());
          if (a.type === "remove") {
            const [removed] = d.keys.splice(a.id, 1);
            delete d.offline[removed];
            for (const w of this.sockets())
              if (w.deserializeAttachment().token === removed)
                w.close(4001, "Removed");
          }
        }
      }
      this.save(d);
    } catch (e) {
      ws.send(JSON.stringify({ error: e.message }));
    }
  }
  webSocketClose(ws) {
    let d = this.data,
      token = ws.deserializeAttachment()?.token;
    if (!d || !d.keys.includes(token)) return;
    const online = this.online(d);
    if (!online[d.keys.indexOf(token)]) d.offline[token] = Date.now();
    let i = online.findIndex((o, j) => o && !d.s.players[j].bot);
    if (!online[d.s.host] && i >= 0) {
      d.s.host = i;
      d.s.v++;
    }
    this.save(d);
  }
  webSocketError(ws) {
    ws.close(1011, "Reconnect");
    this.webSocketClose(ws);
  }
  async alarm() {
    for (let w of this.sockets()) w.close(4001, "Expired");
    this.data = null;
    await this.ctx.storage.deleteAll();
  }
}
