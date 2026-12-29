import { MAX_BOX, NEW_PER_DAY, isDue, type Card, type Cards } from "./srs";
import { ein, sentence, type EinSentence, type Sentence } from "./sentences";
import { gapFor, storyWords, type Reading, type Story, type StoryGap } from "./stories";
import { WORDS, wordsOf, meaningOptions, pictureOptions, picturesClash, shuffle, type Level, type Rng, type Word } from "./words";

export type Question =
  | { kind: "intro"; word: Word; isNew: true }
  | { kind: "pick-picture" | "pick-word"; word: Word; options: Word[]; isNew?: boolean }
  | { kind: "meaning"; word: Word; options: Word[]; isNew?: false }
  | { kind: "article"; word: Word; isNew?: false }
  | { kind: "ein"; word: Word; item: EinSentence; isNew?: false }
  | { kind: "gap"; word: Word; item: StoryGap; isNew?: boolean }
  | { kind: "reading"; word: Word; item: Reading; isNew?: false }
  | { kind: "sentence"; word: Word; item: Sentence; isNew?: false }
  | { kind: "type"; word: Word; prompt: "english" | "picture"; isNew?: false };

/** Modes made of single questions, played in Round.tsx. */
export type RoundMode = "daily" | "picture" | "type" | "race" | "sentence" | "ein" | "boss" | "story";
/** Modes played on a board of pairs. */
export type BoardMode = "memory" | "connect" | "match";
export type Mode = RoundMode | BoardMode;

export const BOSS_QUESTIONS = 10;

export const MAX_DUE = 30;

export function dueWords(cards: Cards, today: string, words = WORDS): Word[] {
  return words
    .filter((w) => cards[w.id] && isDue(cards[w.id], today))
    .sort((a, b) => cards[a.id].due.localeCompare(cards[b.id].due) || cards[a.id].box - cards[b.id].box);
}

export function newWords(cards: Cards, today: string, words = WORDS, rng: Rng = Math.random): Word[] {
  const doneToday = words.filter((w) => cards[w.id]?.introduced === today).length;
  const room = Math.max(0, NEW_PER_DAY - doneToday);
  return shuffle(words.filter((w) => !cards[w.id]), rng).slice(0, room);
}

export function typeQuestion(word: Word, rng: Rng = Math.random): Question {
  return { kind: "type", word, prompt: word.image && rng() < 0.5 ? "picture" : "english" };
}

export function pictureQuestion(word: Word, isNew: boolean, rng: Rng = Math.random): Question {
  return {
    kind: rng() < 0.5 ? "pick-picture" : "pick-word",
    word, options: pictureOptions(word, 4, rng), isNew,
  };
}

export const meaningQuestion = (word: Word, rng: Rng = Math.random): Question =>
  ({ kind: "meaning", word, options: meaningOptions(word, 4, rng) });

/**
 * Due words are typed. New words arrive in small groups: first a picture question,
 * then typed. A word without a picture gets an intro card and a meaning question first.
 */
export function buildDaily(cards: Cards, today: string, words = WORDS, rng: Rng = Math.random): Question[] {
  const due = shuffle(dueWords(cards, today, words).slice(0, MAX_DUE), rng);
  const fresh = newWords(cards, today, words, rng);
  const groups: Word[][] = [];
  for (let i = 0; i < fresh.length; i += 4) groups.push(fresh.slice(i, i + 4));
  if (!groups.length) return due.map((w) => typeQuestion(w, rng));

  const out: Question[] = [];
  const share = Math.ceil(due.length / groups.length);
  groups.forEach((group, i) => {
    for (const w of group)
      out.push(w.image ? pictureQuestion(w, true, rng) : { kind: "intro", word: w, isNew: true });
    for (const w of due.slice(i * share, (i + 1) * share)) out.push(typeQuestion(w, rng));
    for (const w of group) if (!w.image) out.push(meaningQuestion(w, rng));
    // Same order as the introductions, so no word is typed straight after it was shown.
    for (const w of group) out.push(typeQuestion(w, rng));
  });
  return out;
}

/** Known words first, above all due ones and those that keep going wrong. */
export function practiceWords(pool: Word[], cards: Cards, today: string, n: number, rng: Rng = Math.random, mix = true): Word[] {
  const score = (w: Word) => {
    const c = cards[w.id];
    if (!c) return rng() * 3;
    return 3 + (isDue(c, today) ? 2 : 0) + (3 * c.wrong) / (c.right + c.wrong + 1) + rng() * 3;
  };
  const scored = pool.map((w) => ({ w, s: score(w) })).sort((a, b) => b.s - a.s);
  const best = scored.slice(0, n).map((x) => x.w);
  return mix ? shuffle(best, rng) : best;
}

/** Higher means weaker: often wrong, or still in a low box. */
export const weakness = (c: Card) => (2 * c.wrong) / (c.right + c.wrong + 1) + (MAX_BOX - c.box) / MAX_BOX;

/** Ten questions on the ten weakest words the learner has met, in as many styles as possible. */
export function buildBoss(cards: Cards, words = WORDS, rng: Rng = Math.random): Question[] {
  const weakest = shuffle(words.filter((w) => cards[w.id]), rng)
    .sort((a, b) => weakness(cards[b.id]) - weakness(cards[a.id]))
    .slice(0, BOSS_QUESTIONS);
  const used = new Map<string, number>();
  const questions = weakest.map((w) => {
    const kinds: (() => Question)[] = [() => typeQuestion(w, rng), () => meaningQuestion(w, rng)];
    if (w.image) kinds.push(() => pictureQuestion(w, false, rng));
    if (w.article) kinds.push(() => ({ kind: "article", word: w }));
    const gaps = ein(w);
    if (gaps.length) kinds.push(() => ({ kind: "ein", word: w, item: shuffle(gaps, rng)[0] }));
    kinds.push(() => ({ kind: "sentence", word: w, item: sentence(w) }));
    // Take whichever style has come up least so far.
    const options = shuffle(kinds, rng).map((make) => make());
    const q = options.reduce((a, b) => ((used.get(b.kind) ?? 0) < (used.get(a.kind) ?? 0) ? b : a));
    used.set(q.kind, (used.get(q.kind) ?? 0) + 1);
    return q;
  });
  return shuffle(questions, rng);
}

/** Words for a board of pairs, with no two confusable pictures when `pictures` is set. */
export function boardWords(
  n: number, pictures: boolean, level: Level, topic: string | null, cards: Cards, today: string,
  avoid: string[] = [], rng: Rng = Math.random,
): Word[] {
  const usable = wordsOf(level).filter((w) => !pictures || w.image);
  const ranked = practiceWords(usable, cards, today, usable.length, rng, false);
  const rank = (w: Word) => (topic && w.topic !== topic ? 2 : 0) + (avoid.includes(w.id) ? 1 : 0);
  const picked: Word[] = [];
  // The chosen topic first. Other topics only fill up a board that would be too small.
  for (const w of ranked.sort((a, b) => rank(a) - rank(b))) {
    if (picked.length === n) break;
    if (!pictures || !picked.some((p) => picturesClash(p, w))) picked.push(w);
  }
  return picked;
}

/** Can this game be played with the topic? Some topics have few pictures, or no naming words. */
export function canPlay(mode: Mode, level: Level, topic: string | null): boolean {
  const words = wordsOf(level).filter((w) => !topic || w.topic === topic);
  const fits = {
    picture: (w: Word) => !!w.image, memory: (w: Word) => !!w.image, connect: (w: Word) => !!w.image,
    race: (w: Word) => !!w.article, ein: (w: Word) => ein(w).length > 0,
  }[mode as string] ?? (() => true);
  return words.filter(fits).length >= 3;
}

export function buildPractice(
  mode: "picture" | "type" | "race" | "sentence" | "ein", level: Level, topic: string | null, cards: Cards, today: string, rng: Rng = Math.random,
): Question[] {
  const pool = wordsOf(level).filter((w) => !topic || w.topic === topic);
  if (mode === "race")
    return practiceWords(pool.filter((w) => w.article), cards, today, 60, rng).map((word) => ({ kind: "article", word }));
  if (mode === "sentence")
    return practiceWords(pool, cards, today, 8, rng).map((word) => ({ kind: "sentence", word, item: sentence(word) }));
  if (mode === "ein")
    return practiceWords(pool.filter((w) => ein(w).length), cards, today, 10, rng)
      .map((word) => ({ kind: "ein", word, item: shuffle(ein(word), rng)[0] }));
  if (mode === "type") return practiceWords(pool, cards, today, 10, rng).map((w) => typeQuestion(w, rng));
  return practiceWords(pool.filter((w) => w.image), cards, today, 10, rng).map((word, i) => ({
    kind: i < 5 ? "pick-picture" : "pick-word", word, options: pictureOptions(word, 4, rng),
  }));
}

export const STORY_GAPS = 7;

/**
 * After a story: what happened, then its words in their sentences. Words you haven't
 * met count as new, as long as today's 10 new words aren't used up.
 */
export function buildStoryQuiz(story: Story, cards: Cards, today: string, rng: Rng = Math.random): Question[] {
  let room = Math.max(0, NEW_PER_DAY - wordsOf(story.level).filter((w) => cards[w.id]?.introduced === today).length);
  // Due words first, then words you haven't met, then the rest.
  const rank = (w: Word) => (!cards[w.id] ? 1 : isDue(cards[w.id], today) ? 0 : 2);
  const words = shuffle(storyWords(story), rng).sort((a, b) => rank(a) - rank(b));
  return [
    ...story.questions.map((q): Question => ({
      kind: "reading", word: WORDS.find((w) => w.id === q.word)!,
      item: { question: q.question, answer: q.answer, options: shuffle([q.answer, ...q.wrong], rng), reason: q.reason },
    })),
    ...shuffle(words.slice(0, STORY_GAPS), rng).map((word): Question => ({
      kind: "gap", word, item: gapFor(story, word, rng), isNew: !cards[word.id] && room-- > 0,
    })),
  ];
}

/** A missed question comes back later in the same round, freshly mixed. */
export function retryQuestion(q: Question): Question {
  if (q.kind === "pick-picture" || q.kind === "pick-word")
    return { ...q, options: pictureOptions(q.word), isNew: false };
  if (q.kind === "meaning") return meaningQuestion(q.word);
  return q;
}
