import { MAX_BOX, type Cards } from "./srs";
import type { Verdict } from "./answer";
import type { Question } from "./session";
import type { Word } from "./words";

export type Kind = Question["kind"] | "memory" | "connect" | "match";

const XP: Record<Kind, number> = {
  intro: 2, "pick-picture": 10, "pick-word": 10, meaning: 10, article: 5, ein: 8, type: 15, sentence: 15, gap: 10, reading: 10,
  memory: 8, connect: 8, match: 5,
};

/**
 * What an answer does to the word's box.
 * full: right moves it up when due, wrong sends it to box 1.
 * down: only part of the word was tested, so it can go down but not up.
 * none: the question tests grammar or memory, not whether you know the word.
 */
export const EFFECT: Record<Kind, "full" | "down" | "none"> = {
  intro: "none", "pick-picture": "full", "pick-word": "full", meaning: "full", type: "full",
  connect: "full", match: "full", article: "down", gap: "full", ein: "none", sentence: "none", reading: "none", memory: "none",
};

/** Mistakes earn nothing, but never cost anything. */
export function xpFor(kind: Kind, verdict: Verdict): number {
  if (verdict === "wrong") return 0;
  return verdict === "almost" ? Math.ceil(XP[kind] / 2) : XP[kind];
}

/** Extra XP for the n-th right answer in a row. */
export const comboBonus = (n: number) => (n >= 10 ? 5 : n >= 5 ? 3 : n >= 3 ? 2 : 0);

/** Right adds one, "almost" keeps the combo, wrong ends it. */
export const nextCombo = (n: number, v: Verdict) => (v === "correct" ? n + 1 : v === "almost" ? n : 0);

/** Level 2 needs 100 XP, level 3 needs 300, level 4 needs 600: each step is 100 bigger. */
const startOf = (level: number) => 50 * level * (level - 1);

export function levelInfo(xp: number) {
  let level = 1;
  while (xp >= startOf(level + 1)) level++;
  const from = startOf(level);
  const to = startOf(level + 1);
  return { level, share: (xp - from) / (to - from), toNext: to - xp };
}

/** 0 to 1. Full when every word of the topic is in the last box. */
export function topicProgress(words: Word[], cards: Cards): number {
  if (!words.length) return 0;
  return words.reduce((n, w) => n + (cards[w.id]?.box ?? 0), 0) / (words.length * MAX_BOX);
}
