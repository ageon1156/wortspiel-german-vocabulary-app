import wordsJson from "../../data/words.json";
import conflictsJson from "../../data/picture-conflicts.json";
import synonymsJson from "../../data/synonyms.json";

export type Article = "der" | "die" | "das";
export interface Word {
  id: string;
  german: string;
  article: Article | null;
  plural: string | null;
  wordType: string;
  english: string;
  pronunciation: string;
  example: string;
  exampleEnglish: string;
  topic: string;
  image: string | null;
}

export const WORDS = wordsJson as Word[];
export const TOPICS = [...new Set(WORDS.map((w) => w.topic))];
export const SYNONYMS = synonymsJson as Record<string, string[]>;
const CONFLICTS = conflictsJson as string[][];
const byId = new Map(WORDS.map((w) => [w.id, w]));

export const getWord = (id: string) => byId.get(id);
export const full = (w: Word) => (w.article ? `${w.article} ${w.german}` : w.german);

/** Could these two pictures be mistaken for each other in the same round? */
export function picturesClash(a: Word, b: Word): boolean {
  return a.image === b.image || CONFLICTS.some((g) => g.includes(a.id) && g.includes(b.id));
}

export type Rng = () => number;

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The word plus others whose pictures cannot be confused with it or each other. */
export function pictureOptions(word: Word, count = 4, rng: Rng = Math.random, words = WORDS): Word[] {
  const others = shuffle(words.filter((w) => w.image && w.id !== word.id), rng);
  // Same-topic words first: they make a more useful question.
  others.sort((a, b) => Number(b.topic === word.topic) - Number(a.topic === word.topic));
  const picked = [word];
  for (const w of others) {
    if (picked.length === count) break;
    if (!picked.some((p) => picturesClash(p, w))) picked.push(w);
  }
  return shuffle(picked, rng);
}

/** The word plus others of the same kind, for choosing the English meaning. */
export function meaningOptions(word: Word, count = 4, rng: Rng = Math.random): Word[] {
  const others = shuffle(WORDS.filter((w) => w.id !== word.id), rng);
  const score = (w: Word) => Number(w.wordType === word.wordType) * 2 + Number(w.topic === word.topic);
  others.sort((a, b) => score(b) - score(a));
  return shuffle([word, ...others.slice(0, count - 1)], rng);
}
