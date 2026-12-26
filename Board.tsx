import React from "react";
import { board, colors, groups } from "./atlas.mjs";
import {
  ArrowLeft,
  Globe2,
  Ticket,
  Palmtree,
  HandCoins,
  LockKeyhole,
  Siren,
  CircleHelp,
} from "lucide-react";
export const money = (v: number) => "$" + v.toLocaleString("en-US");
export function Pawn({ color }) {
  return (
    <i
      className="pawn"
      style={{ "--tone": colors[color] } as React.CSSProperties}
    />
  );
}
export function Scene({ t }) {
  return (
    <div
      className="scene"
      style={{
        backgroundPosition:
          (t.art % 6) * 20 + "% " + (Math.floor(t.art / 6) * 100) / 3 + "%",
        borderColor: groups[t.group],
      }}
    />
  );
}
const icons = {
  Start: ArrowLeft,
  Chance: CircleHelp,
  World: Globe2,
  Tax: HandCoins,
  Jail: LockKeyhole,
  "To jail": Siren,
  Holiday: Palmtree,
};
function cell(i) {
  return i <= 9
    ? [10 - i, 10]
    : i <= 18
      ? [1, 19 - i]
      : i <= 27
        ? [i - 17, 1]
        : [10, i - 26];
}
function Piece({ p, index }) {
  const [pos, set] = React.useState(p.pos);
  React.useEffect(() => {
    if (pos === p.pos) return;
    let delta = (36 + p.pos - pos) % 36;
    let tm = setTimeout(() => set(delta > 15 ? p.pos : (pos + 1) % 36), 68);
    return () => clearTimeout(tm);
  }, [p.pos, pos]);
  const [x, y] = cell(pos);
  return (
    <span
      title={p.name}
      className="piece"
      style={{
        left: (x - 1) * 10 + 1.1 + (index % 3) * 2.35 + "%",
        top: (y - 1) * 10 + 2 + Math.floor(index / 3) * 3 + "%",
      }}
    >
      <Pawn color={p.color} />
    </span>
  );
}
export function Dice({ values }) {
  return (
    <div className="dice">
      {values.map((v, i) => (
        <div key={i}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((j) => (
            <i
              key={j}
              style={{
                opacity: [
                  [4],
                  [0, 8],
                  [0, 4, 8],
                  [0, 2, 6, 8],
                  [0, 2, 4, 6, 8],
                  [0, 2, 3, 5, 6, 8],
                ][v - 1].includes(j)
                  ? 1
                  : 0,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
export function Board({ s, inspect }) {
  return (
    <div className="board">
      <div className="world">
        <div className="logo">
          <small>INTERNATIONAL</small>BUSINESS
        </div>
        {s && s.phase !== "lobby" ? (
          <Dice key={s.rolls} values={s.dice} />
        ) : (
          <div className="stamp">✦　ATLAS EDITION　✦</div>
        )}
      </div>
      {board.map((t: any) => {
        const [x, y] = cell(t.i),
          Icon = icons[t.name] || Ticket,
          d = s?.deeds[t.i];
        return (
          <button
            title={t.name}
            onClick={() => inspect(t)}
            key={t.i}
            style={{ gridColumn: x, gridRow: y }}
            className={
              "tile " +
              (t.price ? "city" : "special s" + t.i) +
              (d?.mort ? " mort" : "")
            }
          >
            {t.price ? (
              <>
                <Scene t={t} />
                <strong>{t.name}</strong>
                <span>{money(t.price)}</span>
              </>
            ) : (
              <>
                <Icon />
                <strong>{t.name}</strong>
              </>
            )}
            {d?.owner >= 0 && (
              <b
                className="flag"
                style={{ background: colors[s.players[d.owner].color] }}
              >
                {d.mort
                  ? "M"
                  : d.level === 5
                    ? "▥"
                    : d.level
                      ? "⌂" + d.level
                      : ""}
              </b>
            )}
          </button>
        );
      })}
      {s?.phase !== "lobby" &&
        s?.players.map((p, i) => !p.out && <Piece key={i} p={p} index={i} />)}
    </div>
  );
}
