import React, { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import {
  Compass,
  BookOpen,
  Volume2,
  VolumeX,
  Users,
  Copy,
  Plus,
  ArrowRight,
  Dices,
  X,
  Bot,
  LogOut,
  Globe2,
  Handshake,
  Wallet,
  Maximize2,
  MessageCircle,
  Trophy,
} from "lucide-react";
import "@fontsource-variable/outfit";
import "@fontsource/cinzel/latin-900.css";
import "./style.css";
import { Board, Pawn, Scene, money } from "./Board";
import { board, groups, colors } from "./atlas.mjs";
import { actor, owned, worth, rent, complete } from "./engine.mjs";
import { connect, url, configured } from "./client";

let sound: AudioContext;
function ping(f = 620) {
  if (localStorage.mute === "yes" || !sound) return;
  let oscillator = sound.createOscillator(),
    g = sound.createGain();
  oscillator.frequency.value = f;
  oscillator.connect(g);
  g.connect(sound.destination);
  g.gain.value = 0.08;
  g.gain.exponentialRampToValueAtTime(0.001, sound.currentTime + 0.18);
  oscillator.start();
  oscillator.stop(sound.currentTime + 0.2);
}
document.addEventListener(
  "pointerdown",
  () => {
    if (window.AudioContext) {
      sound ??= new AudioContext();
      sound.resume();
    }
  },
  { passive: true },
);
function Guide() {
  const [step, set] = state(0),
    [sample, pick] = state(0);
  const lessons = [
    [
      "Take a seat",
      "Choose a name and pawn. Create a private room and share the code, or start practice against a computer. Each player starts with $15,000.",
      "Choose a pawn",
    ],
    [
      "Travel",
      "Roll both dice. Passing Start earns $2,000. Doubles grant another roll after your turn. Three consecutive doubles send you to jail.",
      "Roll the dice",
    ],
    [
      "Invest",
      "Buy an open city or decline to start an auction if enabled. Each bid adds $100 or more. Passing is final. The last high bidder pays.",
      "Buy Agra for $1,300",
    ],
    [
      "Build a set",
      "Collect all three cities of one colour to double base rent. Develop evenly up to four houses and then a hotel. Inspect any city for rates.",
      "Inspect a deed",
    ],
    [
      "Raise funds",
      "Sell buildings evenly for half cost. Mortgage a cleared city for 50% of its price. It earns no rent and breaks the set until released for 55%. Trade on your roll or end step.",
      "Mortgage Agra for $650",
    ],
    [
      "Stay solvent",
      "Tax costs $1,200. Holiday pays $800. Chance and World cards resolve immediately. In jail, pay $500 before rolling or try doubles. Three misses cost $500 and end that turn.",
      "Read the final rule",
    ],
    [
      "Win the table",
      "If you cannot cover a debt after liquidation, declare bankruptcy. Last solvent player wins. In unlimited games, market dues start at $50 on table round 26 and rise $50 per round. Timed games rank by net worth after the chosen turn count. Tap the board to inspect a city.",
      "Start again",
    ],
  ];
  return (
    <>
      <small>ATLAS RULES · {step + 1} / 7</small>
      <h2>{lessons[step][0]}</h2>
      <p>{lessons[step][1]}</p>
      <div className="row">
        {step === 0 ? (
          colors.map((_, i) => (
            <button
              key={i}
              onClick={() => pick(i)}
              className={sample === i ? "on" : ""}
            >
              <Pawn color={i} />
            </button>
          ))
        ) : (
          <>
            <Pawn color={sample} />
            <b>
              {
                [
                  "",
                  "Start · $15,000",
                  "Rolled 2 + 3 · Agra",
                  "Agra · $13,700",
                  "Agra · Rent $156",
                  "Agra mortgaged · $14,350",
                  "Final net worth · $15,000",
                ][step]
              }
            </b>
          </>
        )}
      </div>
      <button
        className="gold"
        onClick={() => {
          ping();
          set((step + 1) % 7);
        }}
      >
        {lessons[step][2]} <ArrowRight />
      </button>
      <details>
        <summary>Quick reference</summary>
        {lessons.map(([h, d]) => (
          <p key={h}>
            <b>{h}</b> · {d}
          </p>
        ))}
      </details>
    </>
  );
}
function Trade({ s, id, send, close }) {
  let old = s.trade;
  const [to, target] = state(
      old?.from ?? s.players.findIndex((p, i) => !p.out && i !== id),
    ),
    [give, G] = state<number[]>(old?.take || []),
    [take, T] = state<number[]>(old?.give || []),
    [cash, C] = state(-(old?.cash || 0));
  function list(who, items, set) {
    return (
      <div className="row wrap">
        {owned(s, who).map((t) => (
          <button
            className={items.includes(t.i) ? "on" : ""}
            key={t.i}
            onClick={() =>
              set(
                items.includes(t.i)
                  ? items.filter((i) => i !== t.i)
                  : items.concat(t.i),
              )
            }
          >
            {t.name}
            {s.deeds[t.i].mort ? " (M)" : ""}
          </button>
        ))}
      </div>
    );
  }
  return (
    <>
      <h2>{old ? "Counteroffer" : "Trade"}</h2>
      <select
        value={to}
        disabled={!!old}
        onChange={(e) => {
          target(+e.target.value);
          T([]);
        }}
      >
        {s.players.map(
          (p, i) =>
            i !== id &&
            !p.out && (
              <option key={i} value={i}>
                {p.name} · {money(p.cash)}
              </option>
            ),
        )}
      </select>
      <h4>You give</h4>
      {list(id, give, G)}
      <h4>You receive</h4>
      {list(to, take, T)}
      <label>
        Cash · positive to give, negative to request
        <input
          type="number"
          value={cash || ""}
          placeholder="0"
          onChange={(e) => C(+e.target.value)}
        />
      </label>
      <button
        className="gold"
        onClick={() => {
          send("offer", { to, give, take, cash });
          close();
        }}
      >
        Send offer
      </button>
    </>
  );
}
function App() {
  const [d, set] = state<any>(null),
    [error, fail] = state(""),
    [popup, show] = state<any>(null),
    [name, N] = state(localStorage.guest || ""),
    [color, C] = state(0),
    [key, K] = state(url.searchParams.get("room") || ""),
    [tab, tabSet] = state("Activity"),
    [mute, M] = state(localStorage.mute === "yes"),
    [now, tick] = state(Date.now()),
    [zoom, Z] = state(false),
    [bid, B] = state(0);
  const [{ enter, send, leave, restore, resume }] = state(() =>
    connect(set, fail),
  );
  effect(() => {
    restore();
    let timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  effect(() => {
    let t = setTimeout(() => fail(""), 3800);
    return () => clearTimeout(t);
  }, [error]);
  let s = d?.game,
    id = d?.id,
    P = s?.players,
    j = s && actor(s),
    p = P?.[id],
    q = P?.[j],
    host = s?.host === id,
    me = id === j && !!s,
    c = s?.config,
    lobby = s?.phase === "lobby",
    over = s?.phase === "over",
    playing = s && !lobby && !over,
    tr = s?.trade,
    b = s?.auction,
    t = board[p?.pos],
    practice = d?.room === "practice";
  const secs = playing
    ? Math.ceil((s.at + c.timer * 1000 - now - (d.offset || 0)) / 1000)
    : 0;
  const advance =
    playing &&
    (q.bot ||
      (!d.online[j] && now + (d.offset || 0) - d.offline[j] >= 60000) ||
      (c.timer && secs <= 0));
  effect(() => {
    if (!advance || d.disconnected) return;
    let x = setTimeout(() => send("advance"), q.bot ? 850 : 400);
    return () => clearTimeout(x);
  }, [s?.v, advance, d?.disconnected]);
  effect(() => {
    if (playing) {
      ping(me ? 720 : 380);
      document.title = (me ? "Your turn" : q.name) + " · Atlas Exchange";
    } else document.title = "Atlas Exchange";
  }, [j, playing]);
  effect(() => {
    if (s?.rolls) ping(260);
    B(0);
  }, [s?.rolls, b?.high]);
  effect(() => {
    if (popup === "trade" && (!me || over)) show(null);
  }, [me, over]);
  const close = () => show(null);
  function go(code: string) {
    localStorage.guest = name.trim() || "Guest " + (color + 1);
    enter(code, localStorage.guest, color);
  }
  function action(type, title, primary = false) {
    return (
      <button className={primary ? "gold" : ""} onClick={() => send(type)}>
        {title}
      </button>
    );
  }
  function deed(x) {
    let h = s?.deeds[x.i],
      owner = P?.[h?.owner];
    if (!x.price)
      return (
        <>
          <h2>{x.name}</h2>
          <p>
            {
              {
                Start: "Earn $2,000 each lap.",
                Jail: "Visitors are safe. Inmates may pay bail or try for doubles.",
                Holiday: "Collect $800.",
                Tax: "Pay $1,200.",
                Chance: "Resolve a Chance card.",
                World: "Resolve a World card.",
                "To jail": "Move directly to jail.",
              }[x.name]
            }
          </p>
        </>
      );
    return (
      <>
        <div className="deed">
          <Scene t={x} />
          <div>
            <small>{x.country}</small>
            <h2>{x.name}</h2>
            {money(x.price)} · {owner?.name || "Bank"}
          </div>
        </div>
        <div className="row wrap">
          {board
            .filter((y: any) => y.group === x.group)
            .map((y) => (
              <button key={y.i} onClick={() => show(y)}>
                {y.name}
              </button>
            ))}
        </div>
        <p>
          {h?.mort
            ? "Mortgaged"
            : s
              ? "Current rent " + money(rent(s, x))
              : "Base rent " + money(x.rents[0])}{" "}
          · Build {money(x.build)}
        </p>
        {x.rents.map((v, i) => (
          <div className={"rate " + (h?.level === i ? "active" : "")} key={i}>
            {
              [
                "Base / full set",
                "1 house",
                "2 houses",
                "3 houses",
                "4 houses",
                "Hotel",
              ][i]
            }
            <b>
              {money(v)}
              {!i && " / " + money(2 * v)}
            </b>
          </div>
        ))}
        {me && playing && !b && !tr && h.owner === id && (
          <div className="row wrap">
            {[
              h.mort
                ? ["release", "Release " + money(Math.round(x.price * 0.55))]
                : ["mortgage", "Mortgage " + money(x.price / 2)],
              ...(complete(s, x) && h.level < 5 ? [["build", "Build"]] : []),
              ...(h.level ? [["sell", "Sell level"]] : []),
            ].map(([type, title]) => (
              <button key={type} onClick={() => send(type, { i: x.i })}>
                {title}
              </button>
            ))}
          </div>
        )}
      </>
    );
  }
  function decision() {
    if (tr)
      return (
        <>
          <b>
            {P[tr.from].name} → {P[tr.to].name}
          </b>
          <p>
            Gives{" "}
            {tr.give
              .map((i) => board[i].name + (s.deeds[i].mort ? " (M)" : ""))
              .join(", ")}{" "}
            {money(Math.max(0, tr.cash))}
            <br />
            Requests{" "}
            {tr.take
              .map((i) => board[i].name + (s.deeds[i].mort ? " (M)" : ""))
              .join(", ")}{" "}
            {money(Math.max(0, -tr.cash))}
          </p>
          {me ? (
            <div className="row">
              {action("accept", "Accept", true)}
              {action("reject", "Reject")}
              <button onClick={() => show("trade")}>Counter</button>
            </div>
          ) : (
            tr.from === id && action("cancel", "Withdraw")
          )}
        </>
      );
    if (b)
      return (
        <>
          <b>Auction · {board[b.tile].name}</b>
          <p>
            {P[b.winner]?.name || "Open"} · {money(b.high)}
          </p>
          {me && (
            <div className="row">
              <input
                aria-label="Bid"
                type="number"
                min={b.high + 100}
                step="100"
                value={bid || b.high + 100}
                onChange={(e) => B(+e.target.value)}
              />
              <button
                className="gold"
                onClick={() => send("bid", { amount: bid || b.high + 100 })}
              >
                Bid
              </button>
              {action("pass", "Pass")}
            </div>
          )}
        </>
      );
    if (!me)
      return (
        <p>
          {q.name} · {board[q.pos].name} {q.jail ? " · In jail" : ""}
        </p>
      );
    if (s.phase === "roll")
      return (
        <>
          {p.jail > 0 &&
            action("bail", "Bail $500 · " + p.jail + " tries left")}
          {action(
            "roll",
            <>
              <Dices /> Roll dice
            </>,
            true,
          )}
        </>
      );
    if (s.phase === "buy")
      return (
        <>
          <button onClick={() => show(t)}>
            {t.name} · Rent {money(rent(s, t))}
          </button>
          <div className="row">
            {action("buy", "Buy " + money(t.price), true)}
            {action("decline", c.auctions ? "Auction" : "Decline")}
          </div>
        </>
      );
    if (s.phase === "debt")
      return (
        <>
          <p>Raise {money(-p.cash)} from your assets.</p>
          {action("bankrupt", "Declare bankruptcy")}
        </>
      );
    return action("end", s.extra ? "Roll again →" : "End turn", true);
  }
  const players =
    s &&
    P.map((u, i) => (
      <div
        className={"player " + (playing && j === i ? "selected" : "")}
        key={i}
      >
        <Pawn color={u.color} />
        <div>
          <b>
            {u.name}
            {id === i ? " (you)" : ""}
          </b>
          <span>
            {!d.online[i] ? "Offline · " : ""}
            {lobby
              ? i === s.host
                ? "Host"
                : u.ready
                  ? "Ready"
                  : "Waiting"
              : u.out
                ? "Eliminated"
                : owned(s, i).length + " deeds · Net " + money(worth(s, i))}
          </span>
        </div>
        {lobby ? (
          host &&
          i !== id && (
            <button title="Remove" onClick={() => send("remove", { id: i })}>
              <X />
            </button>
          )
        ) : (
          <strong className="note" key={u.cash}>
            {money(u.cash)}
          </strong>
        )}
      </div>
    ));
  function config(fields) {
    send("config", { ...c, ...fields });
  }
  return (
    <>
      <header>
        <div className="brand">
          <Compass /> Atlas Exchange
        </div>
        <nav>
          <button onClick={() => show("guide")}>
            <BookOpen /> Rules
          </button>
          <button
            title="Sound"
            onClick={() => {
              localStorage.mute = mute ? "no" : "yes";
              M(!mute);
              ping();
            }}
          >
            {mute ? <VolumeX /> : <Volume2 />}
          </button>
          <button title="Expand board" onClick={() => Z(!zoom)}>
            <Maximize2 />
          </button>
          {s && (
            <button
              title="Leave table"
              onClick={() => {
                leave();
                Z(false);
                K("");
              }}
            >
              <LogOut />
            </button>
          )}
        </nav>
      </header>
      <main className={zoom ? "zoom" : ""}>
        <Board s={s} inspect={show} />
        <aside>
          {!s ? (
            <section className="welcome">
              <small>
                <Globe2 /> WORLD PROPERTY GAME
              </small>
              <h1>Play the world.</h1>
              <p>
                Build your portfolio across 24 cities.
                <br />
                Bring 2–6 players to the table.
              </p>
              <label>
                Player name
                <input
                  value={name}
                  maxLength={18}
                  placeholder="Enter your name"
                  onChange={(e) => N(e.target.value)}
                />
              </label>
              <label>Choose your token</label>
              <div className="tokens">
                {colors.map((v, i) => (
                  <button
                    key={i}
                    title={["Red", "Teal", "Gold", "Violet", "Blue", "Pink"][i]}
                    className={color === i ? "on" : ""}
                    onClick={() => C(i)}
                  >
                    <Pawn color={i} />
                  </button>
                ))}
              </div>
              {configured && (
                <>
                  <button className="gold" onClick={() => go("new")}>
                    <Plus /> Create room
                  </button>
                  <div className="row">
                    <input
                      autoCapitalize="characters"
                      placeholder="Room code"
                      aria-label="Room code"
                      maxLength={8}
                      value={key}
                      onChange={(e) => K(e.target.value.trim().toUpperCase())}
                    />
                    <button disabled={key.length !== 8} onClick={() => go(key)}>
                      Join <ArrowRight />
                    </button>
                  </div>
                </>
              )}
              <button
                className={configured ? "quiet" : "gold"}
                onClick={() => go("practice")}
              >
                <Bot /> Practice vs computer · 20 turns
              </button>
              {localStorage.practice && (
                <button className="quiet" onClick={resume}>
                  Resume practice
                </button>
              )}
              {configured &&
                localStorage.lastRoom &&
                localStorage["seat-" + localStorage.lastRoom] && (
                  <button
                    className="quiet"
                    onClick={() => go(localStorage.lastRoom)}
                  >
                    Reconnect · {localStorage.lastRoom}
                  </button>
                )}
            </section>
          ) : lobby ? (
            <section>
              <small>
                <Users /> PRIVATE TABLE · {P.length}/6
              </small>
              <h2>
                {d.room}{" "}
                <button
                  title="Copy invite"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(location.href);
                      fail("Invite copied");
                    } catch {
                      fail(location.href);
                    }
                  }}
                >
                  <Copy />
                </button>
              </h2>
              {players}
              {host ? (
                <>
                  <button onClick={() => send("bot")}>
                    <Bot /> Add computer
                  </button>
                  <label>
                    Game length
                    <select
                      value={c.limit}
                      onChange={(e) => config({ limit: +e.target.value })}
                    >
                      <option value={0}>Last player standing</option>
                      <option value={10}>10 turns per seat</option>
                      <option value={20}>20 turns per seat</option>
                    </select>
                  </label>
                  <label>
                    Turn timer
                    <select
                      value={c.timer}
                      onChange={(e) => config({ timer: +e.target.value })}
                    >
                      <option value={0}>Off</option>
                      <option value={60}>60 seconds</option>
                      <option value={120}>120 seconds</option>
                    </select>
                  </label>
                  {!c.limit && (
                    <p>
                      Market dues begin in round 26 at $50 and rise $50 each
                      round.
                    </p>
                  )}
                  <button onClick={() => config({ auctions: !c.auctions })}>
                    Auctions {c.auctions ? "on" : "off"}
                  </button>
                  {action("start", "Start game", true)}
                </>
              ) : (
                <>
                  <p>
                    {c.limit
                      ? c.limit + " turns per seat"
                      : "Last player standing"}{" "}
                    · Auctions {c.auctions ? "on" : "off"} ·{" "}
                    {c.timer ? c.timer + "s" : "No timer"}
                  </p>
                  {action("ready", p.ready ? "Unready" : "Ready up", true)}
                </>
              )}
            </section>
          ) : over ? (
            <section>
              <small>
                <Trophy /> FINAL STANDINGS
              </small>
              <h1>{P[s.rank[0]].name} wins!</h1>
              <p>
                {s.rolls} rolls · {P.reduce((a, u) => a + u.laps, 0)} trips
                around the world
              </p>
              {s.rank.map((i, n) => (
                <div key={i}>
                  <b>#{n + 1}</b>
                  {players[i]}
                  <p>
                    Rent collected {money(P[i].earned)} · Best deal{" "}
                    {money(P[i].best)}
                  </p>
                </div>
              ))}
              <button className="gold" onClick={leave}>
                Back to lobby
              </button>
            </section>
          ) : (
            <>
              <section className="turn">
                <small>
                  {practice ? "PRACTICE" : d.room}　/　
                  {c.limit
                    ? "ROUND " + Math.ceil(s.turns / P.length) + " / " + c.limit
                    : "TURN " + s.turns}
                  {c.timer ? " · " + Math.max(0, secs) + "s" : ""}
                </small>
                <h2>
                  <Pawn color={q.color} />{" "}
                  {me ? "Your turn" : q.name + "'s turn"}
                </h2>
                {s.card && (
                  <div className="card" key={s.rolls}>
                    {s.card.join(" · ")}
                  </div>
                )}
                {d.disconnected ? "Reconnecting…" : decision()}
                {!d.online[j] && (
                  <p>
                    Offline · Computer takes over in{" "}
                    {Math.max(
                      0,
                      Math.ceil((d.offline[j] + 60000 - now - d.offset) / 1000),
                    )}
                    s.
                  </p>
                )}
                <div className="row">
                  <button onClick={() => tabSet("Assets")}>
                    <Wallet /> Assets
                  </button>
                  <button
                    disabled={!me || !!tr || !["roll", "end"].includes(s.phase)}
                    onClick={() => show("trade")}
                  >
                    <Handshake /> Trade
                  </button>
                </div>
              </section>
              <section>{players}</section>
              <section>
                <div className="row">
                  {["Activity", "Assets", ...(practice ? [] : ["Chat"])].map(
                    (x) => (
                      <button
                        key={x}
                        onClick={() => tabSet(x)}
                        className={tab === x ? "on" : ""}
                      >
                        {x}
                        {x === "Chat" && " " + s.chat.length}
                      </button>
                    ),
                  )}
                </div>
                {tab === "Chat" ? (
                  <>
                    <div className="row">
                      {["👏", "🎲", "🤝", "😅"].map((text) => (
                        <button
                          key={text}
                          onClick={() => send("chat", { text })}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                    <form
                      className="row"
                      onSubmit={(e) => {
                        e.preventDefault();
                        let input = e.currentTarget.elements.namedItem(
                          "message",
                        ) as HTMLInputElement;
                        send("chat", { text: input.value });
                        input.value = "";
                      }}
                    >
                      <input
                        placeholder="Message"
                        name="message"
                        maxLength={160}
                      />
                      <button>
                        <MessageCircle />
                      </button>
                    </form>
                    <div className="feed">
                      {s.chat.map(([n, m], i) => (
                        <p key={i}>
                          {n} · {m}
                        </p>
                      ))}
                    </div>
                  </>
                ) : tab === "Activity" ? (
                  <div className="feed">
                    {s.log.map((m, i) => (
                      <p key={i}>{m}</p>
                    ))}
                  </div>
                ) : (
                  <div className="row wrap">
                    {owned(s, id).map((x: any) => (
                      <button
                        key={x.i}
                        style={{ borderBottomColor: groups[x.group] }}
                        onClick={() => show(x)}
                      >
                        {x.name}
                      </button>
                    ))}
                    {!owned(s, id).length && <p>No deeds yet.</p>}
                  </div>
                )}
              </section>
            </>
          )}
        </aside>
      </main>
      {popup && (
        <div className="shade" onClick={close}>
          <section onClick={(e) => e.stopPropagation()}>
            <button aria-label="Close" className="close" onClick={close}>
              <X />
            </button>
            {popup === "guide" ? (
              <Guide />
            ) : popup === "trade" ? (
              <Trade s={s} id={id} send={send} close={close} />
            ) : (
              deed(popup)
            )}
          </section>
        </div>
      )}
      {error && (
        <div className="toast" onClick={() => fail("")}>
          {error}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
