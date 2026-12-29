import type { Verdict } from "../lib/answer";
import { einReason, type Ein, type EinSentence } from "../lib/sentences";
import type { Word } from "../lib/words";

const CHOICES: Ein[] = ["ein", "eine", "einen"];
interface Props { word: Word; item: EinSentence; picked: string | null; onAnswer: (v: Verdict, reason: string, picked: string) => void }

export function EinGap({ word, item, picked, onAnswer }: Props) {
  return (
    <>
      <h1 className="ask">ein, eine or einen?</h1>
      <div className="prompt stack">
        <p className="sentence" lang="de">
          {item.before}
          {picked ? <b className={`art ${word.article}`}>{item.gap}</b> : <span className="gap" aria-label="gap" />}
          {item.after}
        </p>
        <p className="muted">{item.english}</p>
      </div>
      <div className="grid three">
        {CHOICES.map((c) => (
          <button key={c} type="button" lang="de" disabled={!!picked}
            className={`option article ${!picked ? "" : c === item.gap ? "is-right" : c === picked ? "is-wrong" : "is-dim"}`}
            onClick={() => !picked && onAnswer(c === item.gap ? "correct" : "wrong", einReason(word, item.gap), c)}>
            {c}
          </button>
        ))}
      </div>
    </>
  );
}
