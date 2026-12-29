/** Leitner boxes. A word in box n comes back after INTERVALS[n - 1] days. */
export const INTERVALS = [1, 2, 4, 8, 16];
export const MAX_BOX = INTERVALS.length;
export const NEW_PER_DAY = 10;

export interface Card {
  box: number;
  /** Local calendar day, YYYY-MM-DD */
  due: string;
  introduced: string;
  right: number;
  wrong: number;
}
export type Cards = Record<string, Card>;

/** Today in the learner's own time zone, not UTC. */
export function dayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

export const isDue = (card: Card, today: string) => card.due <= today;

/** First meeting: whatever the learner guessed, the word starts in box 1. */
export const introduce = (today: string): Card => ({
  box: 1, due: addDays(today, INTERVALS[0]), introduced: today, right: 0, wrong: 0,
});

/**
 * Wrong: back to box 1. Right: up one box, but only if the word was due, so
 * extra practice cannot rush it. `canPromote` is false for questions that test
 * only part of the word, such as its article.
 */
export function grade(card: Card, correct: boolean, today: string, canPromote = true): Card {
  if (!correct) return { ...card, box: 1, due: addDays(today, INTERVALS[0]), wrong: card.wrong + 1 };
  const next = { ...card, right: card.right + 1 };
  if (!canPromote || !isDue(card, today)) return next;
  const box = Math.min(card.box + 1, MAX_BOX);
  return { ...next, box, due: addDays(today, INTERVALS[box - 1]) };
}

/** "Almost" right: the word stays in its box and waits that box's time again. */
export function keepBox(card: Card, today: string): Card {
  const next = { ...card, right: card.right + 1 };
  return isDue(card, today) ? { ...next, due: addDays(today, INTERVALS[card.box - 1]) } : next;
}

export interface Streak { count: number; last: string | null; best: number }

export function bumpStreak(s: Streak, today: string): Streak {
  if (s.last === today) return s;
  const count = s.last === addDays(today, -1) ? s.count + 1 : 1;
  return { count, last: today, best: Math.max(s.best, count) };
}

/** A streak still counts today if yesterday was played. */
export const currentStreak = (s: Streak, today: string) =>
  s.last === today || s.last === addDays(today, -1) ? s.count : 0;
