import type { Question } from "../lib/session";
import type { Verdict } from "../lib/answer";
import { full, type Word } from "../lib/words";
import { Full, Picture, Speaker } from "../ui";

type Q = Extract<Question, { options: Word[] }>;
interface Props { q: Q; picked: string | null; onAnswer: (v: Verdict, reason: string, picked: string) => void }

export function PictureMatch({ q, picked, onAnswer }: Props) {
  const { word, options } = q;
  const pictures = q.kind === "pick-picture";

  const choose = (o: Word) => {
    if (picked) return;
    if (o.id === word.id) onAnswer("correct", "", o.id);
    else onAnswer("wrong", pictures ? `That picture is ${full(o)}, “${o.english}”.` : `${full(o)} means “${o.english}”.`, o.id);
  };

  const mark = (o: Word) =>
    !picked ? "" : o.id === word.id ? "is-right" : o.id === picked ? "is-wrong" : "is-dim";

  return (
    <>
      <h1 className="ask">{pictures ? "Tap the right picture" : "Which word fits the picture?"}</h1>
      <div className="prompt">
        {pictures ? (
          <><p className="big"><Full word={word} /></p><Speaker text={full(word)} /></>
        ) : (
          <Picture word={word} />
        )}
      </div>
      <div className={pictures ? "grid pictures" : "grid words"}>
        {options.map((o, i) => (
          <button key={o.id} type="button" className={`option ${mark(o)}`} disabled={!!picked}
            aria-label={pictures ? `Picture ${i + 1}` : undefined} onClick={() => choose(o)}>
            {pictures ? <Picture word={o} /> : <Full word={o} />}
          </button>
        ))}
      </div>
    </>
  );
}
