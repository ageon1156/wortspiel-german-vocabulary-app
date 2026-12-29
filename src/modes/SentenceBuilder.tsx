import { useMemo, useState } from "react";
import type { Verdict } from "../lib/answer";
import { checkOrder, type Sentence } from "../lib/sentences";
import { shuffle, type Word } from "../lib/words";

interface Props { word: Word; item: Sentence; answered: boolean; onAnswer: (v: Verdict, reason: string, built: string) => void }

export function SentenceBuilder({ word, item, answered, onAnswer }: Props) {
  // Positions in the original sentence, so a word that appears twice stays two tiles.
  const bank = useMemo(() => {
    const ids = item.tokens.map((_, i) => i);
    let mixed = shuffle(ids);
    for (let n = 0; n < 5 && mixed.every((x, i) => x === i); n++) mixed = shuffle(ids);
    return mixed;
  }, [item]);
  const [built, setBuilt] = useState<number[]>([]);
  const full = built.length === bank.length;

  return (
    <>
      <h1 className="ask">Put the words in order</h1>
      <p className="medium">{item.english}</p>
      <div className="built" lang="de" aria-label="Your sentence">
        {built.map((id) => (
          <button key={id} type="button" className="token" disabled={answered} onClick={() => setBuilt(built.filter((x) => x !== id))}>
            {item.tokens[id]}
          </button>
        ))}
        {full && <span className="end">{item.end}</span>}
      </div>
      <div className="bank" lang="de" aria-label="Words to use">
        {bank.map((id) => {
          const used = built.includes(id);
          return (
            <button key={id} type="button" className={`token ${used ? "used" : ""}`} disabled={answered || used}
              aria-hidden={used} onClick={() => setBuilt([...built, id])}>
              {item.tokens[id]}
            </button>
          );
        })}
      </div>
      {!answered && (
        <button type="button" className="primary" disabled={!full} onClick={() => {
          const words = built.map((id) => item.tokens[id]);
          const r = checkOrder(words, word);
          onAnswer(r.ok ? "correct" : "wrong", r.reason, words.join(" ") + item.end);
        }}>Check</button>
      )}
    </>
  );
}
