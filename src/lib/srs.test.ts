import { describe, expect, it } from "vitest";
import { addDays, bumpStreak, currentStreak, dayKey, grade, introduce, keepBox, type Card } from "./srs";
import { buildDaily, dueWords, retryQuestion, type Question } from "./session";
import { parseProgress } from "./store";
import { xpFor } from "./xp";
import { WORDS, getWord } from "./words";

const D = "2026-03-10";
const card = (over: Partial<Card> = {}): Card => ({ box: 1, due: D, introduced: "2026-03-01", right: 0, wrong: 0, ...over });

describe("days", () => {
  it("crosses months, leap days and clock changes", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
    expect(addDays("2026-10-24", 2)).toBe("2026-10-26");
  });
  it("uses the local date", () => expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05"));
});

describe("Leitner boxes", () => {
  it("climbs through 1, 2, 4, 8 and 16 days, then stays at 16", () => {
    let c = introduce(D);
    let day = D;
    const gaps: number[] = [];
    for (let i = 0; i < 6; i++) {
      gaps.push([1, 2, 4, 8, 16].find((n) => addDays(day, n) === c.due)!);
      day = c.due;
      c = grade(c, true, day);
    }
    expect(gaps).toEqual([1, 2, 4, 8, 16, 16]);
    expect(c.box).toBe(5);
  });
  it("sends a wrong answer to box 1, due tomorrow, from any box", () => {
    for (const box of [1, 2, 3, 4, 5])
      expect(grade(card({ box, due: "2026-04-01" }), false, D)).toMatchObject({ box: 1, due: "2026-03-11", wrong: 1 });
  });
  it("does not move up twice in one day, early, or again after a mistake", () => {
    const once = grade(card(), true, D);
    expect(grade(once, true, D)).toMatchObject({ box: 2, due: once.due });
    expect(grade(grade(card({ box: 4 }), false, D), true, D)).toMatchObject({ box: 1, due: "2026-03-11" });
  });
  it("moves up when overdue, counting from today", () => {
    expect(grade(card({ due: "2026-02-01" }), true, D)).toMatchObject({ box: 2, due: "2026-03-12" });
  });
  it("article-only questions can send a word down but not up", () => {
    expect(grade(card({ box: 3 }), true, D, false)).toMatchObject({ box: 3, due: D });
    expect(grade(card({ box: 3 }), false, D, false).box).toBe(1);
  });
  it("almost keeps the box and reschedules only if due", () => {
    expect(keepBox(card({ box: 3 }), D)).toMatchObject({ box: 3, due: "2026-03-14" });
    expect(keepBox(card({ box: 3, due: "2026-03-12" }), D).due).toBe("2026-03-12");
  });
});

describe("daily session", () => {
  const position = (qs: Question[], id: string, typed: boolean) =>
    qs.findIndex((q) => q.word.id === id && (q.kind === "type") === typed);

  it("starts with 10 new words, each introduced before it is typed", () => {
    for (let run = 0; run < 50; run++) {
      const qs = buildDaily({}, D);
      const ids = new Set(qs.map((q) => q.word.id));
      expect(ids.size).toBe(10);
      for (const id of ids) {
        const intro = qs[position(qs, id, false)];
        expect(intro.kind === "intro").toBe(getWord(id)!.image === null);
        expect(position(qs, id, true)).toBeGreaterThan(position(qs, id, false) + 1);
      }
    }
  });
  it("mixes in every due word once and leaves out words that are not due", () => {
    const cards = Object.fromEntries(WORDS.slice(0, 12).map((w, i) => [w.id, card({ due: i < 7 ? D : "2026-03-11" })]));
    expect(dueWords(cards, D)).toHaveLength(7);
    const qs = buildDaily(cards, D);
    for (const [i, w] of WORDS.slice(0, 12).entries())
      expect(qs.filter((q) => q.word.id === w.id)).toHaveLength(i < 7 ? 1 : 0);
    // 10 introductions, 10 typed, and a meaning question for each new word without a picture
    const plain = qs.filter((q) => q.kind === "intro").length;
    expect(qs).toHaveLength(7 + 20 + plain);
  });
  it("counts new words already met today towards the 10", () => {
    const cards = Object.fromEntries(WORDS.slice(0, 7).map((w) => [w.id, introduce(D)]));
    expect(buildDaily(cards, D).filter((q) => q.isNew)).toHaveLength(3);
  });
  it("retries are no longer marked as new", () => {
    const q = buildDaily({}, D).find((x) => x.kind.startsWith("pick"))!;
    expect(retryQuestion(q).isNew).toBe(false);
  });
});

describe("streak, XP and saved files", () => {
  it("grows on consecutive days, restarts after a gap, and counts a day once", () => {
    let s = bumpStreak({ count: 0, last: null, best: 0 }, D);
    s = bumpStreak(bumpStreak(s, D), "2026-03-11");
    expect(s).toMatchObject({ count: 2, best: 2 });
    expect(currentStreak(s, "2026-03-12")).toBe(2);
    expect(currentStreak(s, "2026-03-13")).toBe(0);
    expect(bumpStreak(s, "2026-03-13")).toMatchObject({ count: 1, best: 2 });
  });
  it("never takes XP away", () => {
    for (const k of ["intro", "pick-picture", "article", "type", "ein", "sentence", "memory", "connect", "match"] as const)
      for (const v of ["correct", "almost", "wrong"] as const) expect(xpFor(k, v)).toBeGreaterThanOrEqual(0);
  });
  it("reads its own export and rejects other files", () => {
    const text = JSON.stringify({ version: 1, xp: 50, cards: { zug: card(), bad: { box: 2 } }, streak: { count: 1, last: D, best: 3 } });
    expect(parseProgress(text)).toMatchObject({ xp: 50, cards: { zug: { box: 1 } }, streak: { best: 3 } });
    expect(parseProgress(text).cards.bad).toBeUndefined();
    for (const bad of ["", "[]", "null", '{"version":2,"cards":{}}']) expect(() => parseProgress(bad)).toThrow();
  });
});
