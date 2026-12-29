import { useSyncExternalStore } from "react";
import { bumpStreak, dayKey, grade, introduce, keepBox, MAX_BOX, type Cards, type Streak } from "./srs";
import type { Verdict } from "./answer";
import type { Level, Word } from "./words";
import { comboBonus, EFFECT, xpFor, type Kind } from "./xp";

interface AnswerOptions {
  isNew?: boolean;
  /** The answer was obvious, e.g. the last pair left on a board, so it can't move a word up. */
  gaveAway?: boolean;
}
export interface Gain { xp: number; bonus: number }

const KEY = "wortspiel.v1";

export interface Progress {
  version: 1;
  xp: number;
  cards: Cards;
  streak: Streak;
  bestRace: number;
  bestMatch: number;
  bossWins: number;
  autoSpeak: boolean;
  storiesRead: string[];
  /** The word list being played. */
  level: Level;
}

const empty = (): Progress => ({
  version: 1, xp: 0, cards: {}, streak: { count: 0, last: null, best: 0 }, bestRace: 0, bestMatch: 0, bossWins: 0, autoSpeak: true, level: "A2", storiesRead: [],
});

const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

/** Read a saved or imported file. Throws if it isn't Wortspiel progress. */
export function parseProgress(text: string): Progress {
  const raw = JSON.parse(text);
  if (!raw || typeof raw !== "object" || raw.version !== 1 || !raw.cards || typeof raw.cards !== "object")
    throw new Error("not Wortspiel progress");
  const cards: Cards = {};
  for (const [id, c] of Object.entries<any>(raw.cards)) {
    if (!c || !isDay(c.due) || !isDay(c.introduced)) continue;
    cards[id] = {
      box: Math.min(MAX_BOX, Math.max(1, count(c.box))), due: c.due, introduced: c.introduced,
      right: count(c.right), wrong: count(c.wrong),
    };
  }
  return {
    version: 1, xp: count(raw.xp), cards,
    streak: {
      count: count(raw.streak?.count), best: count(raw.streak?.best),
      last: isDay(raw.streak?.last) ? raw.streak.last : null,
    },
    bestRace: count(raw.bestRace), bestMatch: count(raw.bestMatch), bossWins: count(raw.bossWins),
    autoSpeak: raw.autoSpeak !== false,
    storiesRead: Array.isArray(raw.storiesRead) ? raw.storiesRead.filter((s: unknown) => typeof s === "string") : [],
    level: raw.level === "B1" ? "B1" : "A2",
  };
}

function load(): Progress {
  try {
    const text = localStorage.getItem(KEY);
    if (!text) return empty();
    try {
      return parseProgress(text);
    } catch {
      localStorage.setItem(`${KEY}.damaged`, text); // keep it, never overwrite silently
      return empty();
    }
  } catch {
    return empty();
  }
}

let state = load();
let saveFailed = false;
const listeners = new Set<() => void>();

export function setProgress(next: Progress) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
  listeners.forEach((l) => l());
}

// Another tab saved: take its version, so the two don't overwrite each other.
if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  });

export const getProgress = () => state;
export const couldNotSave = () => saveFailed;
export const useProgress = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), getProgress);

/** Save one answer. Returns the XP earned. */
export function recordAnswer(kind: Kind, word: Word, verdict: Verdict, combo: number, opts: AnswerOptions = {}): Gain {
  const today = dayKey();
  const cards = { ...state.cards };
  const card = cards[word.id];
  if (opts.isNew && !card) cards[word.id] = introduce(today);
  else if (card && EFFECT[kind] !== "none") {
    if (verdict === "almost") cards[word.id] = keepBox(card, today);
    else cards[word.id] = grade(card, verdict === "correct", today, EFFECT[kind] === "full" && !opts.gaveAway);
  }
  const gain = { xp: xpFor(kind, verdict), bonus: verdict === "correct" ? comboBonus(combo) : 0 };
  setProgress({ ...state, xp: state.xp + gain.xp + gain.bonus, cards });
  return gain;
}

export interface RoundResult { race?: number; match?: number; bossWon?: boolean; story?: string }

export const BOSS_BONUS = 30;

export function finishRound({ race = 0, match = 0, bossWon = false, story }: RoundResult = {}) {
  setProgress({
    ...state, streak: bumpStreak(state.streak, dayKey()),
    bestRace: Math.max(state.bestRace, race), bestMatch: Math.max(state.bestMatch, match),
    storiesRead: story && !state.storiesRead.includes(story) ? [...state.storiesRead, story] : state.storiesRead,
    bossWins: state.bossWins + (bossWon ? 1 : 0), xp: state.xp + (bossWon ? BOSS_BONUS : 0),
  });
}
