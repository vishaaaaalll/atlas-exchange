import React from "react";
import { board, colors, groups } from "./atlas.mjs";
export const money = (v: number) => "$" + v.toLocaleString("en-US");
export function Pawn({ color }) {
  return (
    <i
      className="pawn"
      style={{ "--tone": colors[color] } as React.CSSProperties}
    />
  );
}

// Native 1586 × 992 coordinates follow the four uneven edges of the photograph.
const bottom = [1293, 1144, 1008, 881, 765, 626, 505, 386, 260, 78];
const left = [694, 617, 541, 467, 393, 318, 241, 163];
const top = [99, 331, 444, 555, 666, 775, 886, 994, 1105, 1218];
const right = [166, 243, 317, 392, 467, 542, 617, 693];
function rect(i: number) {
  if (i < 10)
    return [bottom[i], 773, (i ? bottom[i - 1] : 1510) - bottom[i] - 3, 158];
  if (i < 18) return [92, left[i - 10], 244, 70];
  if (i < 28)
    return [top[i - 18], 35, (top[i - 17] || 1483) - top[i - 18] - 5, 129];
  return [1226, right[i - 28], 266, 69];
}
const X = (v: number) => v / 15.86 + "%",
  Y = (v: number) => v / 9.92 + "%";
export function Scene({ t }) {
  const [x, y, w, h] = rect(t.i);
  return (
    <div
      className="cutout"
      style={{
        aspectRatio: w / h,
        backgroundSize: 158600 / w + "% " + 99200 / h + "%",
        backgroundPosition:
          (x / (1586 - w)) * 100 + "% " + (y / (992 - h)) * 100 + "%",
      }}
    />
  );
}
function Piece({ p, index }) {
  const [pos, set] = React.useState(p.pos);
  React.useEffect(() => {
    if (pos === p.pos) return;
    let delta = (36 + p.pos - pos) % 36;
    let tm = setTimeout(() => set(delta > 15 ? p.pos : (pos + 1) % 36), 68);
    return () => clearTimeout(tm);
  }, [p.pos, pos]);
  const [x, y, w, h] = rect(pos);
  return (
    <span
      title={p.name}
      className="piece"
      style={{
        left: X(x + w / 2 + ((index % 3) - 1) * Math.min(36, w / 3)),
        top: Y(y + h / 2 + (index < 3 ? -1 : 1) * Math.min(h / 5, 25)),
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
  const play = s && s.phase !== "lobby";
  return (
    <div className="board" aria-label="International Business">
      {board.map((t) => {
        const [x, y, w, h] = rect(t.i),
          d = s?.deeds[t.i];
        return (
          <button
            key={t.i}
            title={t.name}
            aria-label={t.name + (t.price ? " " + money(t.price) : "")}
            className={
              "hit" + (play && s.players[s.turn].pos === t.i ? " landed" : "")
            }
            style={{ left: X(x), top: Y(y), width: X(w), height: Y(h) }}
            onClick={() => inspect(t)}
          >
            {d?.owner >= 0 && (
              <span
                className="flag"
                style={{ background: colors[s.players[d.owner].color] }}
              >
                {d.mort
                  ? "M"
                  : d.level === 5
                    ? "Hotel"
                    : d.level
                      ? "⌂" + d.level
                      : "●"}
              </span>
            )}
          </button>
        );
      })}
      {play && (
        <>
          <Dice key={s.rolls} values={s.dice} />
          {s.players.map((p, i) => !p.out && <Piece key={i} p={p} index={i} />)}
        </>
      )}
    </div>
  );
}
