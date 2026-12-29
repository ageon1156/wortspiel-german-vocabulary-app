import { useRef, useState } from "react";
import type { Verdict } from "./lib/answer";
import { getProgress, recordAnswer, type Gain } from "./lib/store";
import type { Word } from "./lib/words";
import { levelInfo, nextCombo, type Kind } from "./lib/xp";
import { WordCard } from "./ui";

/** Keeps the score of one round and saves every answer. */
export function useScore() {
  const [s, set] = useState({ xp: 0, combo: 0, bestCombo: 0, right: 0, graded: 0, missed: [] as Word[] });
  const now = useRef(s);
  const startLevel = useRef(levelInfo(getProgress().xp).level);

  const add = (kind: Kind, word: Word, verdict: Verdict, opts: { isNew?: boolean; gaveAway?: boolean } = {}): Gain => {
    const p = now.current;
    // A first guess at a new word is not graded, so it can't break or build a combo.
    const combo = opts.isNew ? p.combo : nextCombo(p.combo, verdict);
    const gain = recordAnswer(kind, word, verdict, opts.isNew ? 0 : combo, opts);
    const miss = verdict === "wrong" && !opts.isNew && !p.missed.some((w) => w.id === word.id);
    now.current = {
      xp: p.xp + gain.xp + gain.bonus, combo, bestCombo: Math.max(p.bestCombo, combo),
      right: p.right + (verdict !== "wrong" && !opts.isNew ? 1 : 0), graded: p.graded + (opts.isNew ? 0 : 1),
      missed: miss ? [...p.missed, word] : p.missed,
    };
    set(now.current);
    return gain;
  };
  return { ...s, add, now, startLevel: startLevel.current };
}
export type Score = ReturnType<typeof useScore>;

export const Combo = ({ n }: { n: number }) => (n >= 3 ? <span className="combo">{n} in a row</span> : null);

export function Results({ title, note, score, bonus = 0, actions }: {
  title: string; note?: string; score: Score; bonus?: number; actions: React.ReactNode;
}) {
  const level = levelInfo(getProgress().xp).level;
  return (
    <main className="screen done">
      <h1>{title}</h1>
      <p className="score">+{score.xp + bonus} XP</p>
      {level > score.startLevel && <p className="levelup">You reached level {level}!</p>}
      {note && <p>{note}</p>}
      {score.bestCombo >= 3 && <p>Longest run without a mistake: {score.bestCombo}</p>}
      {score.missed.length > 0 && (
        <>
          <h2>Look at these again</h2>
          {score.missed.map((w) => <WordCard key={w.id} word={w} />)}
        </>
      )}
      <div className="actions">{actions}</div>
    </main>
  );
}
