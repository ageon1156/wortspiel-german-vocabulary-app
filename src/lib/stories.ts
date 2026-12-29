import storiesJson from "../../data/stories.json";
import { full, getWord, shuffle, wordsOf, type Level, type Rng, type Word } from "./words";

export interface Story {
  id: string; level: Level; topic: string; title: string; titleEnglish: string; image: string;
  /** Vocabulary is marked in the German text: [Tür], or [Eier|ei] when the form differs from the id. */
  lines: { german: string; english: string }[];
  questions: { word: string; question: string; answer: string; wrong: string[]; reason: string }[];
}
export interface StoryGap { before: string; gap: string; after: string; english: string; options: string[]; reason: string }
export interface Reading { question: string; answer: string; options: string[]; reason: string }

export const STORIES = storiesJson as Story[];

const slug = (s: string) =>
  s.toLowerCase().replace(/[äöüß]/g, (c) => ({ ä: "ae", ö: "oe", ü: "ue", ß: "ss" })[c]!);

export type Part = string | { text: string; word: Word };

/** Splits a line into plain text and marked words. */
export function parts(german: string): Part[] {
  return german.split(/(\[[^\]]+\])/).filter(Boolean).map((p) => {
    if (!p.startsWith("[")) return p;
    const [text, id] = p.slice(1, -1).split("|");
    const word = getWord(id ?? slug(text));
    if (!word) throw new Error(`stories.json: no word for ${p}`);
    return { text, word };
  });
}

export const plain = (german: string) => parts(german).map((p) => (typeof p === "string" ? p : p.text)).join("");

const marked = (story: Story) =>
  story.lines.flatMap((l) => parts(l.german).filter((p) => typeof p !== "string"));

export const storyWords = (story: Story): Word[] => [...new Set(marked(story).map((m) => m.word))];

/** The word's own sentence with the word left out, and other words from the story to choose from. */
export function gapFor(story: Story, word: Word, rng: Rng = Math.random): StoryGap {
  for (const line of story.lines) {
    const ps = parts(line.german);
    const at = ps.findIndex((p) => typeof p !== "string" && p.word === word);
    if (at < 0) continue;
    const text = (from: Part[]) => from.map((p) => (typeof p === "string" ? p : p.text)).join("");
    const gap = (ps[at] as { text: string }).text;
    const inLine = ps.filter((p) => typeof p !== "string").map((p) => p.word.id);
    const sameKind = (w: Word) => w.wordType === word.wordType && !inLine.includes(w.id);
    const others = [
      ...shuffle(marked(story).filter((m) => sameKind(m.word)).map((m) => m.text), rng),
      // Few verbs or adjectives in one story, so borrow some from the same word list.
      ...shuffle(wordsOf(story.level).filter(sameKind).map((w) => w.german), rng),
    ].filter((t) => t !== gap);
    return {
      before: text(ps.slice(0, at)), gap, after: text(ps.slice(at + 1)), english: line.english,
      options: shuffle([gap, ...[...new Set(others)].slice(0, 3)], rng),
      reason: `${full(word)} means “${word.english}”.`,
    };
  }
  throw new Error(`${word.id} is not in ${story.id}`);
}
