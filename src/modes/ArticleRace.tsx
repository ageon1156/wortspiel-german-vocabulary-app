import type { Verdict } from "../lib/answer";
import { articleReason } from "../lib/articleReason";
import type { Article, Word } from "../lib/words";
import { Picture, Speaker } from "../ui";

const ARTICLES: Article[] = ["der", "die", "das"];
interface Props { word: Word; picked: string | null; onAnswer: (v: Verdict, reason: string, picked: string) => void }

/** The article is what's tested, so nothing is coloured or spoken with it until after the answer. */
export function ArticleRace({ word, picked, onAnswer }: Props) {
  return (
    <>
      <h1 className="ask">der, die or das?</h1>
      <div className="prompt stack">
        <Picture word={word} />
        <div className="row">
          <p className="big" lang="de">
            {picked && <b className={`art ${word.article}`}>{word.article} </b>}{word.german}
          </p>
          <Speaker text={word.german} />
        </div>
        <p className="muted">{word.english}</p>
      </div>
      <div className="grid three">
        {ARTICLES.map((a) => (
          <button key={a} type="button" lang="de" disabled={!!picked}
            className={`option article ${picked ? `shown ${a}` : ""} ${!picked ? "" : a === word.article ? "is-right" : a === picked ? "is-wrong" : "is-dim"}`}
            onClick={() => !picked && onAnswer(a === word.article ? "correct" : "wrong", articleReason(word), a)}>
            {a}
          </button>
        ))}
      </div>
    </>
  );
}
