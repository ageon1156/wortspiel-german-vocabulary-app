import { describe, expect, it } from "vitest";
import { checkAnswer } from "./answer";
import { WORDS, full, getWord } from "./words";

const check = (input: string, id: string) => checkAnswer(input, getWord(id)!);
const verdict = (input: string, id: string) => check(input, id).verdict;

describe("correct answers", () => {
  it("accepts every word in the list exactly as written", () => {
    for (const w of WORDS) expect(checkAnswer(full(w), w).verdict, w.id).toBe("correct");
  });
  it("accepts ae, oe, ue and ss for every word", () => {
    const sub: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", ß: "ss", Ä: "Ae", Ö: "Oe", Ü: "Ue" };
    for (const w of WORDS)
      expect(checkAnswer(full(w).replace(/[äöüßÄÖÜ]/g, (c) => sub[c]), w).verdict, w.id).toBe("correct");
  });
  it("ignores extra spaces, a final full stop and a capital on the article", () => {
    expect(verdict("  Der   Schlüssel. ", "schluessel")).toBe("correct");
  });
  it("accepts umlauts typed as two characters", () => {
    expect(verdict("die Ku\u0308che", "kueche")).toBe("correct");
  });
});

describe("almost", () => {
  it("wrong capitals", () => {
    expect(check("der schlüssel", "schluessel")).toMatchObject({ verdict: "almost", reason: expect.stringContaining("capital") });
    expect(verdict("DER SCHLÜSSEL", "schluessel")).toBe("almost");
    expect(verdict("Umziehen", "umziehen")).toBe("almost");
  });
  it("missing or extra umlaut, or ß mixed up", () => {
    expect(check("die Kuche", "kueche")).toMatchObject({ verdict: "almost", reason: expect.stringContaining("ü") });
    expect(verdict("der Fus", "fuss")).toBe("almost");
    expect(verdict("der Schlüßel", "schluessel")).toBe("almost");
    expect(verdict("die Lämpe", "lampe")).toBe("almost");
    expect(verdict("der kuhlschrank", "kuehlschrank")).toBe("almost");
  });
});

describe("wrong", () => {
  it("right word, wrong article", () => {
    expect(check("die Schlüssel", "schluessel").verdict).toBe("wrong");
    expect(check("der Wohnung", "wohnung")).toMatchObject({ verdict: "wrong", reason: expect.stringContaining("-ung") });
  });
  it("plural instead of singular, even when only the umlaut differs", () => {
    expect(check("der Äpfel", "apfel")).toMatchObject({ verdict: "wrong", reason: expect.stringContaining("plural") });
    expect(verdict("die Türen", "tuer")).toBe("wrong");
  });
  it("another word from the list, a typo, or nonsense", () => {
    expect(check("der Zug", "bus").reason).toContain("train");
    expect(check("der Schlusel", "schluessel").reason).toContain("spelling");
    expect(check("der Quatsch", "schluessel").reason).toContain("der Schlüssel");
  });
  it("article on a word that takes none", () => {
    expect(verdict("die umziehen", "umziehen")).toBe("wrong");
  });
  it("always gives a reason", () => {
    // "die Verwandte" is right for a woman, so it earns a hint instead.
    for (const w of WORDS.filter((x) => !["verwandte", "jugendliche"].includes(x.id))) {
      const r = checkAnswer(w.article ? `${w.article === "der" ? "die" : "der"} ${w.german}` : "xyz", w);
      expect(r.verdict, w.id).toBe("wrong");
      expect(r.reason.length, w.id).toBeGreaterThan(10);
    }
  });
});

describe("nudges, which are not graded", () => {
  it("empty, missing article, article alone, or a good synonym", () => {
    expect(verdict("  ", "zug")).toBe("nudge");
    expect(verdict("Zug", "zug")).toBe("nudge");
    expect(verdict("der ", "zug")).toBe("nudge");
    expect(verdict("der Lift", "aufzug")).toBe("nudge");
  });
});
