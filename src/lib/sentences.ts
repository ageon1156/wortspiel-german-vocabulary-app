import einJson from "../../data/ein-sentences.json";
import orderJson from "../../data/word-order.json";
import { WORDS, type Word } from "./words";

export type Ein = "ein" | "eine" | "einen";
export interface EinSentence { before: string; gap: Ein; after: string; english: string }
export interface Sentence { tokens: string[]; end: string; english: string }

const EXTRA = einJson as { word: string; german: string; english: string }[];
/** Other correct word orders for an example sentence. */
export const OTHER_ORDERS = orderJson as Record<string, string[]>;

function gapIn(german: string, english: string, word: Word): EinSentence | null {
  const m = new RegExp(`^(.*\\s)(ein|eine|einen)( ${word.german}(?=[\\s,.?!]).*)$`).exec(german);
  return m && { before: m[1], gap: m[2] as Ein, after: m[3], english };
}

/** Every sentence where this word follows ein, eine or einen. */
export const ein = (word: Word): EinSentence[] =>
  [
    gapIn(word.example, word.exampleEnglish, word),
    ...EXTRA.filter((e) => e.word === word.id).map((e) => gapIn(e.german, e.english, word)),
  ].filter((x) => x !== null);

export function einReason(word: Word, gap: Ein): string {
  if (word.article === "die") return `It's die ${word.german}, so “a” is eine.`;
  if (word.article === "das") return `It's das ${word.german}, so “a” is ein.`;
  return gap === "einen"
    ? `It's der ${word.german}, and something is done to it (direct object, accusative). Only der words change here: ein becomes einen.`
    : `It's der ${word.german}, and it is what the sentence is about (subject, nominative), so “a” stays ein.`;
}

const split = (text: string) => {
  const end = /[.!?]$/.exec(text)?.[0] ?? "";
  return { tokens: text.slice(0, text.length - end.length).split(" "), end };
};

export const sentence = (word: Word): Sentence => ({ ...split(word.example), english: word.exampleEnglish });

// Verb parts that must stand at the very end of their sentence.
const LAST_VERBS = new Set([
  ...WORDS.filter((w) => w.wordType === "verb").map((w) => w.german.replace("sich ", "")),
  ...`verloren gekauft öffnen schließen rein zu umziehen an weh mit haben bestellen kommen wehtun gefunden abfahren geschrieben verdienen gebrochen klein lassen erhöhen repariert geholfen ausgemacht einrichten vermieten kündigen gegessen gegeben backen abgenommen verschrieben atmen abbiegen gepackt spazieren wechseln besichtigt passiert zeigen arbeiten umsteigen geben entlassen liegen fahren tragen angenommen aufgenommen beschrieben bekommen bringen einladen eingeschlagen eröffnen essen entschieden entstanden finden
geflohen gehört geliehen gemacht gemietet geschenkt gesehen gelesen geschlafen gestochen gezogen halten kaufen machen mieten reisen
runterbringen umgeworfen unterschrieben vergessen weggenommen werden zerstört bezahlen trinken üben`.split(/\s+/),
]);

/** Linking words that send the doing word to the end. */
const TO_THE_END = new Set("weil dass wenn obwohl damit bevor nachdem falls sobald".split(" "));
/** The linking word, when it opens the last part of the sentence. */
const linkIn = (tokens: string[]) => {
  const at = tokens.findLastIndex((t) => t.endsWith(","));
  return at >= 0 && TO_THE_END.has(tokens[at + 1]) ? tokens[at + 1] : null;
};

export function checkOrder(built: string[], word: Word): { ok: boolean; reason: string } {
  const { tokens, end } = split(word.example);
  const text = built.join(" ");
  if (text === tokens.join(" ")) return { ok: true, reason: "" };
  if ((OTHER_ORDERS[word.id] ?? []).some((o) => split(o).tokens.join(" ") === text))
    return { ok: true, reason: "This order works too. The one below is a little more usual." };

  const last = tokens[tokens.length - 1];
  const link = linkIn(tokens);
  if (link && built[built.length - 1] !== last)
    return { ok: false, reason: `After ${link}, the doing word (verb) goes to the end: … ${last}${end}` };
  if (LAST_VERBS.has(last) && built[built.length - 1] !== last)
    return { ok: false, reason: `The second part of the doing word (verb) goes to the end: … ${last}${end}` };
  if (built[0] !== tokens[0])
    return { ok: false, reason: `The word with the capital letter starts the sentence: ${tokens[0]} …` };
  if (built[1] !== tokens[1])
    return { ok: false, reason: `Look at the start: it goes “${tokens.slice(0, 3).join(" ")} …”.` };
  return { ok: false, reason: "Words that belong together stay together, and time usually comes before place." };
}
