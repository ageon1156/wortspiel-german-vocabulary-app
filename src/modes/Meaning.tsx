import type { Verdict } from "../lib/answer";
import { full, type Word } from "../lib/words";
import { Full, Speaker } from "../ui";

interface Props { word: Word; options: Word[]; picked: string | null; onAnswer: (v: Verdict, reason: string, picked: string) => void }

export function Meaning({ word, options, picked, onAnswer }: Props) {
  return (
    <>
      <h1 className="ask">What does it mean?</h1>
      <div className="prompt"><p className="big"><Full word={word} /></p><Speaker text={full(word)} /></div>
      <div className="grid words">
        {options.map((o) => (
          <button key={o.id} type="button" disabled={!!picked}
            className={`option ${!picked ? "" : o.id === word.id ? "is-right" : o.id === picked ? "is-wrong" : "is-dim"}`}
            onClick={() => !picked && (o.id === word.id
              ? onAnswer("correct", "", o.id)
              : onAnswer("wrong", `“${o.english}” is ${full(o)}.`, o.id))}>
            {o.english}
          </button>
        ))}
      </div>
    </>
  );
}
