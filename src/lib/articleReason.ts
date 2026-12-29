import type { Article, Word } from "./words";

// Long German nouns take the article of their last part.
const LAST_PARTS: [string, Article][] = [
  ["schrank", "der"], ["bahn", "die"], ["hof", "der"], ["hafen", "der"], ["karte", "die"],
  ["rad", "das"], ["plan", "der"], ["haus", "das"], ["tisch", "der"], ["zeug", "das"],
  ["zug", "der"], ["zimmer", "das"], ["wagen", "der"], ["sack", "der"], ["lauf", "der"], ["gespräch", "das"],
  ["schirm", "der"], ["fall", "der"], ["geld", "das"], ["zeit", "die"], ["dose", "die"], ["stunde", "die"],
  ["buch", "das"], ["bad", "das"], ["markt", "der"], ["garten", "der"], ["kasten", "der"], ["schuh", "der"], ["gang", "der"],
  ["stift", "der"], ["marke", "die"], ["schule", "die"], ["schrift", "die"], ["aufgabe", "die"], ["kasse", "die"], ["stelle", "die"], ["land", "das"],
];
const PEOPLE = new Set(["arzt", "nachbar", "kollege", "chef", "koch", "polizist", "lehrer",
  "vermieter", "hausmeister", "bauer", "mechaniker", "enkel", "partner", "verwandte", "jugendliche", "schueler",
  "verkaeufer", "kunde", "teilnehmer", "journalist", "schriftsteller", "schauspieler", "zeuge", "dieb"]);
const WEATHER = new Set(["regen", "schnee", "wind", "nebel", "sturm", "blitz"]);
const DEVICES = new Set(["drucker", "computer"]);

/** One plain-English line on why a noun is der, die or das. */
export function articleReason(word: Word): string {
  const { german, article } = word;
  if (!article) return "This word has no article.";
  const g = german.toLowerCase();
  // No die word looks the same in the plural, so these only exist as plurals.
  if (article === "die" && german === word.plural) return "This word is always plural here, and every plural takes die.";

  for (const [part, art] of LAST_PARTS)
    if (g.endsWith(part) && g.length > part.length && art === article) {
      const last = part[0].toUpperCase() + part.slice(1);
      return `The last part of a long word decides: ${art} ${last}, so ${art} ${german}.`;
    }
  if (article === "die" && g.endsWith("ung")) return "Words ending in -ung are always die.";
  if (article === "die" && g.endsWith("ion")) return "Words ending in -ion are always die.";
  for (const end of ["heit", "keit", "schaft", "tät"])
    if (article === "die" && g.endsWith(end)) return `Words ending in -${end} are always die.`;
  if (WEATHER.has(word.id)) return "Most weather words are der: der Regen, der Schnee, der Wind.";
  if (article === "das" && /(chen|lein)$/.test(g)) return "Words ending in -chen are always das.";
  if (PEOPLE.has(word.id))
    return "The basic word for a man or his job is der. For a woman it changes, often to die …-in.";
  if (DEVICES.has(word.id)) return "Machines ending in -er that do a job are usually der.";
  if (article === "die" && g.endsWith("e")) return "Most words ending in -e are die.";
  if (article !== "die" && g.endsWith("e"))
    return `An exception: most words ending in -e are die, but it's ${article} ${german}.`;
  return `No rule helps here, so learn it as one piece: ${article} ${german}.`;
}
