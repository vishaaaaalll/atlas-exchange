import { create, join, move, actor, auto } from "./engine.mjs";
export const url = new URL(location.href);
const storage = localStorage;
let socket: WebSocket,
  room = url.searchParams.get("room") || "",
  snapshot: any,
  session = 0;
const origin = location.origin.replace(/^http/, "ws");
const endpoint =
  import.meta.env.VITE_WS_URL === "same-origin"
    ? origin
    : import.meta.env.VITE_WS_URL ||
      (import.meta.env.DEV ? "ws://" + location.hostname + ":8787" : "");
export const configured = !!endpoint;
function address(key: string) {
  room = key;
  if (room) url.searchParams.set("room", key);
  else url.searchParams.delete("room");
  if (location.protocol !== "file:") history.replaceState({}, "", url);
}
export function connect(update: Function, fail: Function) {
  function paint(data: any) {
    snapshot = data;
    if (data?.room === "practice") storage.practice2 = JSON.stringify(data);
    update(data);
  }
  function leave() {
    session++;
    socket?.close();
    address("");
    paint(null);
  }
  function enter(key: string, name = "", color = 0) {
    if (name.startsWith("Pilot ")) name = "Guest " + name.slice(6, 16);
    const seq = ++session;
    socket?.close();
    if (key === "practice") {
      let s = create();
      join(s, name, color);
      s = move(s, 0, { type: "bot" });
      s.config.limit = 20;
      s = move(s, 0, { type: "start" });
      address(key);
      paint({ game: s, room: key, id: 0, online: [true, true], offline: [] });
      return;
    }
    if (key !== "new" && !/^[A-Z2-9]{8}$/.test(key))
      return fail("Enter an eight-character room code.");
    if (!endpoint)
      return fail(
        "Online rooms need a configured server. Practice is available offline.",
      );
    let ws = (socket = new WebSocket(endpoint + "/" + key)),
      intent = false;
    ws.binaryType = "arraybuffer";
    ws.onopen = () =>
      ws.send(
        JSON.stringify({
          type: "hello",
          name,
          color,
          token: storage["seat-" + key],
        }),
      );
    ws.onmessage = (e) => {
      if (seq !== session) return;
      if (e.data instanceof ArrayBuffer) {
        receiver?.(e.data);
        return;
      }
      let data = JSON.parse(e.data);
      if (data.error) {
        fail(data.error);
        if (!snapshot || snapshot.disconnected) {
          intent = true;
          ws.close();
          if (data.error === "Seat expired") storage.removeItem("seat-" + key);
          leave();
        }
      } else if (data.token) {
        storage["seat-" + data.room] = data.token;
        address(data.room);
        storage.lastRoom = room;
      } else paint({ ...data, offset: data.now - Date.now() });
    };
    ws.onclose = (e) => {
      if (seq !== session || intent) return;
      if (e.code === 4001) {
        storage.removeItem("seat-" + room);
        leave();
        return fail(e.reason);
      }
      if (!snapshot)
        return fail("Cannot reach room server. Check your connection.");
      paint({ ...snapshot, disconnected: true });
      setTimeout(() => seq === session && enter(room), 2200);
    };
  }
  function send(type: string, fields = {}) {
    try {
      const { game: s, id } = snapshot;
      let a = { type, ...fields, v: s.v };
      if (room === "practice") {
        const bot = type === "advance";
        paint({
          ...snapshot,
          game: move(s, bot ? actor(s) : id, bot ? auto(s) : a),
        });
      } else if (socket.readyState === 1) socket.send(JSON.stringify(a));
      else fail("Reconnecting…");
    } catch (e: any) {
      fail(e.message);
    }
  }
  function restore() {
    if (room === "practice" && storage.practice2) {
      address(room);
      paint(JSON.parse(storage.practice2));
    } else if (room && storage["seat-" + room]) enter(room);
  }
  return {
    leave,
    enter,
    send,
    restore,
    resume: () => {
      address("practice");
      restore();
    },
  };
}
let receiver: ((data: ArrayBuffer) => void) | undefined;
export function subscribeAudio(fn: (data: ArrayBuffer) => void) {
  receiver = fn;
  return () => {
    if (receiver === fn) receiver = undefined;
  };
}
export function streamVoice(data: boolean | ArrayBuffer, muted = false) {
  if (socket?.readyState !== 1 || room === "practice") return;
  if (typeof data === "boolean")
    socket.send(
      JSON.stringify({ type: "voice", mode: data ? (muted ? 2 : 1) : 0 }),
    );
  else if (socket.bufferedAmount < 24000) socket.send(data);
}
