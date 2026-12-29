import type { Verdict } from "../lib/answer";
import type { Reading as ReadingItem, StoryGap as Gap } from "../lib/stories";

type OnAnswer = (v: Verdict, reason: string, picked: string) => void;

function Options({ options, answer, reason, picked, onAnswer }: {
  options: string[]; answer: string; reason: string; picked: string | null; onAnswer: OnAnswer;
}) {
  return (
    <div className="grid words" lang="de">
      {options.map((o) => (
        <button key={o} type="button" disabled={!!picked}
          className={`option ${!picked ? "" : o === answer ? "is-right" : o === picked ? "is-wrong" : "is-dim"}`}
          onClick={() => !picked && onAnswer(o === answer ? "correct" : "wrong", reason, o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

export const StoryGap = ({ item, picked, onAnswer }: { item: Gap; picked: string | null; onAnswer: OnAnswer }) => (
  <>
    <h1 className="ask">Which word is missing?</h1>
    <div className="prompt stack">
      <p className="sentence" lang="de">
        {item.before}{picked ? <b>{item.gap}</b> : <span className="gap" aria-label="gap" />}{item.after}
      </p>
      <p className="muted">{item.english}</p>
    </div>
    <Options options={item.options} answer={item.gap} reason={item.reason} picked={picked} onAnswer={onAnswer} />
  </>
);

export const Reading = ({ item, picked, onAnswer }: { item: ReadingItem; picked: string | null; onAnswer: OnAnswer }) => (
  <>
    <h1 className="ask">What happened in the story?</h1>
    <div className="prompt"><p className="sentence" lang="de">{item.question}</p></div>
    <Options options={item.options} answer={item.answer} reason={item.reason} picked={picked} onAnswer={onAnswer} />
  </>
);
