import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import conflicts from "../../data/picture-conflicts.json";
import { SYNONYMS, TOPICS, WORDS, getWord, pictureOptions, picturesClash } from "./words";

it("has complete, unique entries", () => {
  expect(TOPICS).toHaveLength(5);
  expect(new Set(WORDS.map((w) => w.id)).size).toBe(WORDS.length);
  expect(new Set(WORDS.map((w) => w.english)).size, "two words share one English prompt").toBe(WORDS.length);
  for (const w of WORDS) {
    expect(w.wordType === "noun", w.id).toBe(w.article !== null);
    for (const k of ["german", "english", "pronunciation", "example", "exampleEnglish", "topic"] as const)
      expect(w[k], `${w.id}.${k}`).toBeTruthy();
    if (w.image?.startsWith("icon:"))
      expect(existsSync(`src/assets/icons/${w.image.slice(5)}.svg`), w.id).toBe(true);
  }
});

it("only names real words in the helper files", () => {
  for (const id of [...conflicts.flat(), ...Object.keys(SYNONYMS)]) expect(getWord(id), id).toBeDefined();
});

it("never puts two confusable pictures in one round", () => {
  for (const w of WORDS.filter((x) => x.image))
    for (let run = 0; run < 30; run++) {
      const o = pictureOptions(w);
      expect(o).toHaveLength(4);
      expect(o).toContain(w);
      o.forEach((a, i) => o.slice(i + 1).forEach((b) => expect(picturesClash(a, b), `${a.id}/${b.id}`).toBe(false)));
    }
});
