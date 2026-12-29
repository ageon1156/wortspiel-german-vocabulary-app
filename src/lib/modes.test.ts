import { describe, expect, it } from "vitest";
import extra from "../../data/ein-sentences.json";
import { boardWords, buildBoss, buildDaily, buildPractice, canPlay, newWords, weakness } from "./session";
import { OTHER_ORDERS, checkOrder, ein, einReason, sentence } from "./sentences";
import { introduce, type Card } from "./srs";
import { parseProgress } from "./store";
import { LEVELS, WORDS, getWord, meaningOptions, picturesClash, topicsOf, wordsOf } from "./words";
import { articleReason } from "./articleReason";
import { comboBonus, levelInfo, nextCombo, topicProgress } from "./xp";

const D = "2026-03-10";
const card = (over: Partial<Card> = {}): Card => ({ box: 1, due: D, introduced: "2026-03-01", right: 0, wrong: 0, ...over });

describe("ein, eine, einen", () => {
  const all = WORDS.flatMap((w) => ein(w).map((item) => ({ w, item })));
  it("agrees with the word's article everywhere", () => {
    for (const { w, item } of all)
      expect({ der: ["ein", "einen"], die: ["eine"], das: ["ein"] }[w.article!], w.id).toContain(item.gap);
  });
  it("uses every extra sentence and has plenty of each answer", () => {
    for (const e of extra) expect(ein(getWord(e.word)!).some((i) => i.before + i.gap + i.after === e.german), e.german).toBe(true);
    for (const level of LEVELS) {
      const here = all.filter(({ w }) => w.level === level);
      expect(here.filter(({ w, item }) => w.article === "der" && item.gap === "ein").length).toBeGreaterThanOrEqual(8);
      for (const g of ["ein", "eine", "einen"]) expect(here.filter((x) => x.item.gap === g).length, `${level} ${g}`).toBeGreaterThanOrEqual(10);
    }
  });
  it("explains the change from ein to einen", () => {
    expect(einReason(getWord("stuhl")!, "einen")).toContain("accusative");
    expect(einReason(getWord("stuhl")!, "ein")).toContain("nominative");
  });
});

describe("Sentence Builder", () => {
  it("accepts the original and every listed alternative, which must use the same words", () => {
    for (const w of WORDS) {
      const { tokens } = sentence(w);
      expect(tokens.length, w.id).toBeGreaterThanOrEqual(3);
      expect(checkOrder(tokens, w).ok).toBe(true);
      for (const o of OTHER_ORDERS[w.id] ?? []) {
        const t = o.slice(0, -1).split(" ");
        expect([...t].sort(), o).toEqual([...tokens].sort());
        expect(checkOrder(t, w).ok, o).toBe(true);
      }
    }
  });
  it("rejects other orders with a reason", () => {
    const w = getWord("schluessel")!;
    expect(checkOrder(["Ich", "habe", "verloren", "einen", "Schlüssel"], w)).toMatchObject({ ok: false, reason: expect.stringContaining("verloren") });
    expect(checkOrder("Ich bleibe zu Hause, weil ich bin krank".split(" "), getWord("weil")!).reason).toContain("After weil");
    for (const x of WORDS) {
      const r = checkOrder([...sentence(x).tokens].reverse(), x);
      expect(r.ok, x.id).toBe(false);
      expect(r.reason.length).toBeGreaterThan(20);
    }
  });
});

describe("Boss Round", () => {
  it("asks 10 questions on the weakest words, in at least 4 styles", () => {
    const cards = Object.fromEntries(WORDS.slice(0, 40).map((w, i) => [w.id, card(i < 10 ? { wrong: 4 } : { box: 4, right: 5 })]));
    for (let run = 0; run < 30; run++) {
      const qs = buildBoss(cards);
      expect(qs.map((q) => q.word.id).sort()).toEqual(WORDS.slice(0, 10).map((w) => w.id).sort());
      expect(new Set(qs.map((q) => q.kind)).size).toBeGreaterThanOrEqual(4);
    }
  });
  it("ranks mistakes and low boxes as weaker", () => {
    expect(weakness(card({ wrong: 2 }))).toBeGreaterThan(weakness(card({ right: 2 })));
    expect(weakness(card({ box: 1 }))).toBeGreaterThan(weakness(card({ box: 4 })));
  });
});

describe("boards and options", () => {
  it("fills 10-pair boards in every topic without confusable pictures", () => {
    for (const level of LEVELS) for (const topic of [null, ...topicsOf(level)])
      for (let run = 0; run < 30; run++) {
        const b = boardWords(10, true, level, topic, {}, D);
        expect(b.every((w) => w.level === level)).toBe(true);
        expect(new Set(b).size).toBe(10);
        b.forEach((x, i) => b.slice(i + 1).forEach((y) => expect(picturesClash(x, y)).toBe(false)));
      }
  });
  it("gives 4 different meanings, one of them right", () => {
    for (const w of WORDS) {
      const o = meaningOptions(w);
      expect(new Set(o.map((x) => x.english)).size).toBe(4);
      expect(o).toContain(w);
    }
  });
  it("builds every practice mode for every topic", () => {
    for (const level of LEVELS) for (const topic of [null, ...topicsOf(level)])
      for (const m of ["picture", "type", "race", "sentence", "ein"] as const)
        if (canPlay(m, level, topic))
          expect(buildPractice(m, level, topic, {}, D).length, `${m} ${level} ${topic}`).toBeGreaterThanOrEqual(3);
  });
});

describe("levels, combo and topic progress", () => {
  it("levels up at 100, 300 and 600 XP", () => {
    expect([0, 99, 100, 299, 300, 600].map((x) => levelInfo(x).level)).toEqual([1, 1, 2, 2, 3, 4]);
    expect(levelInfo(200)).toMatchObject({ share: 0.5, toNext: 100 });
  });
  it("combo starts paying at 3, survives an almost and ends on a mistake", () => {
    expect([1, 2, 3, 5, 10].map(comboBonus)).toEqual([0, 0, 2, 3, 5]);
    expect([nextCombo(4, "correct"), nextCombo(4, "almost"), nextCombo(4, "wrong")]).toEqual([5, 4, 0]);
  });
  it("topic progress runs from 0 to 1", () => {
    const words = WORDS.slice(0, 2);
    expect(topicProgress(words, {})).toBe(0);
    expect(topicProgress(words, { [words[0].id]: card({ box: 5 }) })).toBe(0.5);
  });
});

describe("A2 and B1 are separate", () => {
  const a2 = wordsOf("A2"), b1 = wordsOf("B1");
  it("both have 300 words, and at least 10 in every topic", () => {
    for (const level of LEVELS) {
      expect(wordsOf(level)).toHaveLength(300);
      for (const t of topicsOf(level)) expect(wordsOf(level).filter((w) => w.topic === t).length, t).toBeGreaterThanOrEqual(10);
    }
  });
  it("games that don't fit a topic are switched off, and every game works with all topics", () => {
    expect(canPlay("race", "A2", "Kleine Wörter")).toBe(false);
    expect(canPlay("sentence", "A2", "Kleine Wörter")).toBe(true);
    for (const level of LEVELS) for (const m of ["picture", "race", "ein", "memory", "connect", "match", "type"] as const)
      expect(canPlay(m, level, null)).toBe(true);
  });
  it("sessions, options and the boss never mix them", () => {
    const cards = Object.fromEntries(WORDS.map((w, i) => [w.id, card({ due: i % 2 ? D : "2026-04-01" })]));
    for (const level of LEVELS) {
      const words = wordsOf(level);
      const all = [...buildDaily({}, D, words), ...buildDaily(cards, D, words), ...buildBoss(cards, words),
        ...(["picture", "type", "race", "sentence", "ein"] as const).flatMap((m) => buildPractice(m, level, null, cards, D))];
      for (const q of all) {
        expect(q.word.level).toBe(level);
        if ("options" in q) expect(q.options.every((o) => o.level === level)).toBe(true);
      }
    }
  });
  it("each has its own 10 new words a day", () => {
    const cards = Object.fromEntries(a2.slice(0, 10).map((w) => [w.id, introduce(D)]));
    expect(newWords(cards, D, a2)).toHaveLength(0);
    expect(newWords(cards, D, b1)).toHaveLength(10);
  });
  it("old saved progress opens in A2 and keeps its cards", () => {
    const old = parseProgress(JSON.stringify({ version: 1, xp: 5, cards: { zug: card() } }));
    expect(old).toMatchObject({ level: "A2", xp: 5, cards: { zug: { box: 1 } } });
  });
  it("article rules never contradict the article", () => {
    for (const w of WORDS.filter((x) => x.article)) {
      const said = articleReason(w).match(/always (der|die|das)/);
      if (said) expect(said[1], w.id).toBe(w.article);
    }
  });
});
