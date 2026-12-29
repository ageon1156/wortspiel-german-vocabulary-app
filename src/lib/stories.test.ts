import { describe, expect, it } from "vitest";
import { STORY_GAPS, buildStoryQuiz } from "./session";
import { introduce, type Cards } from "./srs";
import { STORIES, gapFor, plain, storyWords } from "./stories";
import { parseProgress } from "./store";
import { LEVELS, getWord, wordsOf } from "./words";

const TOPICS = ["Wohnung", "Essen", "Arzt", "Reisen", "Arbeit"];
const D = "2026-03-10";

describe("stories", () => {
  it("has one chapter per topic in each mode", () => {
    for (const l of LEVELS) expect(STORIES.filter((s) => s.level === l).map((s) => s.topic)).toEqual(TOPICS);
  });
  it("marks at least 10 words per chapter, all from its own mode", () => {
    for (const s of STORIES) {
      expect(storyWords(s).length, s.id).toBeGreaterThanOrEqual(10);
      expect(storyWords(s).every((w) => w.level === s.level), s.id).toBe(true);
      for (const l of s.lines) {
        expect(plain(l.german)).not.toMatch(/[[\]|]/);
        expect(l.english).toBeTruthy();
      }
    }
  });
  it("has complete questions with three different answers", () => {
    for (const s of STORIES) {
      expect(s.questions).toHaveLength(3);
      for (const q of s.questions) {
        expect(getWord(q.word)?.level, `${s.id} ${q.word}`).toBe(s.level);
        expect(new Set([q.answer, ...q.wrong]).size).toBe(3);
        expect(q.reason.length).toBeGreaterThan(10);
      }
    }
  });
  it("makes gaps with 4 different options, one right, that rebuild the line", () => {
    for (const s of STORIES) for (const w of storyWords(s)) {
      const g = gapFor(s, w);
      expect(new Set(g.options).size, `${s.id} ${w.id}`).toBe(4);
      expect(g.options).toContain(g.gap);
      expect(s.lines.map((l) => plain(l.german))).toContain(g.before + g.gap + g.after);
    }
  });
});

describe("story questions", () => {
  it("asks what happened first, then the words", () => {
    const qs = buildStoryQuiz(STORIES[0], {}, D);
    expect(qs.map((q) => q.kind)).toEqual([...Array(3).fill("reading"), ...Array(STORY_GAPS).fill("gap")]);
    expect(qs.filter((q) => q.isNew)).toHaveLength(STORY_GAPS);
  });
  it("never goes over the 10 new words a day", () => {
    const story = STORIES[0];
    const others = wordsOf("A2").filter((w) => !storyWords(story).includes(w)).slice(0, 8);
    const cards: Cards = Object.fromEntries(others.map((w) => [w.id, introduce(D)]));
    expect(buildStoryQuiz(story, cards, D).filter((q) => q.isNew)).toHaveLength(2);
  });
  it("asks due words before any others", () => {
    const due = storyWords(STORIES[0]).slice(-3);
    const cards: Cards = Object.fromEntries(due.map((w) => [w.id, { ...introduce("2026-03-01") }]));
    const asked = buildStoryQuiz(STORIES[0], cards, D).filter((q) => q.kind === "gap").map((q) => q.word.id);
    for (const w of due) expect(asked).toContain(w.id);
  });
  it("older saved progress starts with no chapters read", () => {
    expect(parseProgress('{"version":1,"cards":{}}').storiesRead).toEqual([]);
  });
});
