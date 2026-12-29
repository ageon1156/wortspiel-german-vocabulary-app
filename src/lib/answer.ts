import { articleReason } from "./articleReason";
import { SYNONYMS, WORDS, full, type Word } from "./words";

export type Verdict = "correct" | "almost" | "wrong";
export type Check =
  | { verdict: Verdict; reason: string }
  /** Not graded: the learner gets a nudge and can keep typing. */
  | { verdict: "nudge"; reason: string };

const clean = (s: string) =>
  s.normalize("NFC").replace(/[\u200b\u00ad]/g, "").trim().replace(/\s+/g, " ").replace(/[.!?,;]+$/, "").trim();

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const STRICT: Record<string, string> = {
  ä: "(?:ä|ae)", ö: "(?:ö|oe)", ü: "(?:ü|ue)", ß: "(?:ß|ss)",
  Ä: "(?:Ä|Ae|AE)", Ö: "(?:Ö|Oe|OE)", Ü: "(?:Ü|Ue|UE)",
};
const LOOSE: Record<string, string> = {
  ä: "(?:ä|ae|a)", ö: "(?:ö|oe|o)", ü: "(?:ü|ue|u)", ß: "(?:ß|ss|s)", ss: "(?:ss|ß)",
  a: "[aä]", o: "[oö]", u: "[uü]",
};

/** Exact spelling, with ae/oe/ue/ss allowed where the word has ä/ö/ü/ß. */
const strict = (word: string, flags = "") =>
  new RegExp(`^${[...word].map((c) => STRICT[c] ?? escape(c)).join("")}$`, flags);

/** Right letters, but capitals, dots or ß may be off. */
const loose = (word: string) =>
  new RegExp(`^${word.toLowerCase().replace(/ss|[\s\S]/g, (c) => LOOSE[c] ?? escape(c))}$`, "i");

export function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const NOUN = "Naming words (nouns) always start with a capital letter in German.";

export function checkAnswer(input: string, word: Word, synonyms = SYNONYMS, words = WORDS): Check {
  const text = clean(input);
  if (!text) return { verdict: "nudge", reason: "Type your answer first." };

  const m = /^(der|die|das)(?: (.*))?$/i.exec(text);
  const typedArticle = m ? m[1].toLowerCase() : null;
  const body = m ? (m[2] ?? "") : text;

  if (!body) return { verdict: "nudge", reason: "Now add the word after the article." };
  if (word.article && !typedArticle)
    return { verdict: "nudge", reason: "Add der, die or das in front of the word." };

  // Another good translation, but not the word we are practising.
  if ((synonyms[word.id] ?? []).some((s) => strict(s, "i").test(text)))
    return { verdict: "nudge", reason: `“${text}” is a real German word that fits, but here I'm looking for a different one.` };

  const articleOk = typedArticle === word.article;

  if (loose(word.german).test(body) && !isPlural(body, word)) {
    if (!word.article && typedArticle)
      return { verdict: "wrong", reason: "Only naming words (nouns) take der, die or das. This word stands alone." };
    if (!articleOk) return { verdict: "wrong", reason: articleReason(word) };
    if (strict(word.german).test(body)) return { verdict: "correct", reason: "" };
    if (strict(word.german, "i").test(body))
      return {
        verdict: "almost",
        reason: word.article ? NOUN : `Only naming words (nouns) get a capital letter. This is ${typeLabel(word)}.`,
      };
    return { verdict: "almost", reason: umlautReason(body, word) };
  }

  if (isPlural(body, word))
    return { verdict: "wrong", reason: `“${body}” means more than one (plural). For one, it's ${full(word)}.` };

  const other = words.find((w) => w.id !== word.id && loose(w.german).test(body));
  if (other) return { verdict: "wrong", reason: `“${other.german}” means “${other.english}”.` };

  if (editDistance(body.toLowerCase(), word.german.toLowerCase()) <= Math.max(1, Math.floor(word.german.length / 4)))
    return {
      verdict: "wrong",
      reason: `Very close, just a spelling slip.${articleOk ? "" : ` The article is ${word.article} too.`} You wrote “${body}”.`,
    };
  return { verdict: "wrong", reason: `“${word.english}” is “${full(word)}” in German.` };
}

/** Typed the plural, where it is a different word from the singular. */
const isPlural = (body: string, word: Word) =>
  !!word.plural && word.plural !== word.german && strict(word.plural, "i").test(body);

function umlautReason(body: string, word: Word): string {
  const chars = [...new Set(word.german.match(/[äöüß]/gi) ?? [])];
  if (!chars.length) return `No dots or ß in this word: it's ${word.german}.`;
  const list = chars.join(" and ");
  const alt = chars
    .map((c) => ({ ä: "ae", ö: "oe", ü: "ue", ß: "ss" })[c.toLowerCase()])
    .join(" / ");
  const cap = word.article && body[0] !== body[0].toUpperCase() ? " Nouns also need a capital letter." : "";
  return `This word is spelled with ${list}. You can type ${alt} instead.${cap}`;
}

export function typeLabel(word: Word): string {
  const labels: Record<string, string> = {
    noun: "a naming word (noun)",
    verb: "a doing word (verb)",
    adjective: "a describing word (adjective)",
    conjunction: "a linking word (conjunction)",
    adverb: "a word that says how, when or why (adverb)",
    preposition: "a small word that goes before a noun (preposition)",
  };
  return labels[word.wordType] ?? word.wordType;
}
