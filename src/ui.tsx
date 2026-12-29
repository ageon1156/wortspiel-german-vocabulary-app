import { speak, useHasVoice } from "./lib/speech";
import { full, type Word } from "./lib/words";

const icons = import.meta.glob<string>("./assets/icons/*.svg", { query: "?raw", import: "default", eager: true });

export function Picture({ word }: { word: Word }) {
  if (!word.image) return null;
  if (word.image.startsWith("icon:")) {
    const svg = icons[`./assets/icons/${word.image.slice(5)}.svg`];
    return <span className="pic icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg ?? "" }} />;
  }
  return <span className="pic" aria-hidden="true">{word.image}</span>;
}

/** The word with its article, coloured. Only use where the article is not being tested. */
export const Full = ({ word }: { word: Word }) => (
  <span lang="de">
    {word.article && <b className={`art ${word.article}`}>{word.article} </b>}
    {word.german}
  </span>
);

export function Speaker({ text }: { text: string }) {
  const hasVoice = useHasVoice();
  if (!hasVoice) return null;
  return (
    <button type="button" className="speaker" onClick={() => speak(text)} aria-label="Listen">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}

/** Everything about a word, shown after each answer. */
export function WordCard({ word, example = true }: { word: Word; example?: boolean }) {
  return (
    <div className="wordcard">
      <div className="wordcard-top">
        <div>
          <p className="big"><Full word={word} /></p>
          <p className="muted">{word.pronunciation} · {word.english}</p>
        </div>
        <Speaker text={full(word)} />
      </div>
      {word.article && (
        <p>Plural: {word.plural ? <span lang="de">die {word.plural}</span> : "not normally used"}</p>
      )}
      {example && <p className="example"><span lang="de">{word.example}</span><br /><span className="muted">{word.exampleEnglish}</span></p>}
    </div>
  );
}

export interface Last { word: Word; ok: boolean; note: string }

/** What just happened on a board, without interrupting play. */
export function LastMatch({ last, empty }: { last: Last | null; empty: string }) {
  return (
    <section className={`last ${last ? (last.ok ? "correct" : "wrong") : ""}`} role="status">
      {last ? (
        <>
          <p className="reason"><span className="mark" aria-hidden="true">{last.ok ? "✓" : "✗"}</span>{last.note}</p>
          <WordCard word={last.word} />
        </>
      ) : <p className="muted">{empty}</p>}
    </section>
  );
}
