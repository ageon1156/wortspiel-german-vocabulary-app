import { useEffect, useRef, useState } from "react";
import { speak } from "../lib/speech";
import { STORIES, parts, plain, storyWords, type Story } from "../lib/stories";
import { getProgress, useProgress } from "../lib/store";
import type { Level, Word } from "../lib/words";
import { Picture, Speaker, WordCard } from "../ui";

const ABOUT: Record<Level, string> = {
  A2: "Nora moves to Cologne and meets Mr Vogel and his dog Bruno.",
  B1: "Ida hears noises in the cellar, and a search for a secret begins.",
};

const punctuation = (text: string) => /^[^\s\p{L}]*/u.exec(text)![0];

export function StoryList({ level, onOpen, onExit }: { level: Level; onOpen: (s: Story) => void; onExit: () => void }) {
  const { storiesRead } = useProgress();
  return (
    <main className="screen">
      <header className="bar"><button className="close" onClick={onExit} aria-label="Back">✕</button><h1>{level} story</h1></header>
      <p>{ABOUT[level]} The chapters follow on from each other, so start with the first.</p>
      <div className="chapters">
        {STORIES.filter((s) => s.level === level).map((s, i) => (
          <button key={s.id} className="storybutton" onClick={() => onOpen(s)}>
            <span className="pic" aria-hidden="true">{s.image}</span>
            <span>
              <b>{i + 1}. <span lang="de">{s.title}</span></b><br />
              <span className="muted">{s.titleEnglish} · {storyWords(s).length} words</span>
              {storiesRead.includes(s.id) && <><br /><span className="done-mark">✓ Finished</span></>}
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}

export function StoryReader({ story, onDone, onExit }: { story: Story; onDone: () => void; onExit: () => void }) {
  const [shown, setShown] = useState(1);
  const [english, setEnglish] = useState<number[]>([]);
  const [lookup, setLookup] = useState<{ word: Word; key: string } | null>(null);
  const last = useRef<HTMLLIElement>(null);
  const all = shown === story.lines.length;

  useEffect(() => {
    if (shown > 1) last.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [shown]);

  const next = () => {
    setLookup(null);
    if (all) return onDone();
    if (getProgress().autoSpeak) speak(plain(story.lines[shown].german));
    setShown(shown + 1);
  };

  return (
    <main className="screen reading">
      <header className="bar">
        <button className="close" onClick={onExit} aria-label="Back to the chapters">✕</button>
        <div className="track" role="progressbar" aria-label="Progress" aria-valuenow={shown} aria-valuemin={0} aria-valuemax={story.lines.length}>
          <div style={{ width: `${(shown / story.lines.length) * 100}%` }} />
        </div>
        <span className="count">{shown}/{story.lines.length}</span>
      </header>
      <div className="storyhead">
        <span className="pic" aria-hidden="true">{story.image}</span>
        <div><h1 lang="de">{story.title}</h1><p className="muted">{story.titleEnglish}</p></div>
      </div>
      <p className="muted">Tap an underlined word to look it up. Tap EN to see a line in English.</p>
      <ol className="storylines">
        {story.lines.slice(0, shown).map((line, i) => (
          <li key={i} ref={i === shown - 1 ? last : undefined}>
            <p className="german" lang="de">
              {parts(line.german).map((p, j, all) => {
                // Punctuation stays glued to the word before it, so no line starts with a comma.
                if (typeof p === "string") return j ? p.slice(punctuation(p).length) : p;
                const after = all[j + 1];
                return (
                  <span key={j} className="glued">
                    <button type="button" className="inword" aria-expanded={lookup?.key === `${i}-${j}`}
                      onClick={() => {
                        setLookup({ word: p.word, key: `${i}-${j}` });
                        if (getProgress().autoSpeak) speak(p.text);
                      }}>{p.text}</button>
                    {typeof after === "string" && punctuation(after)}
                  </span>
                );
              })}
            </p>
            <div className="tools">
              <Speaker text={plain(line.german)} />
              <button type="button" className="en" aria-expanded={english.includes(i)} aria-label="Show in English"
                onClick={() => setEnglish(english.includes(i) ? english.filter((x) => x !== i) : [...english, i])}>EN</button>
            </div>
            {english.includes(i) && <p className="muted">{line.english}</p>}
          </li>
        ))}
      </ol>
      <button className="primary next" onClick={next}>{all ? "Answer the questions" : "Next line"}</button>
      {lookup && (
        <section className="lookup" role="status">
          <div className="sheet-word"><Picture word={lookup.word} /><WordCard word={lookup.word} example={false} /></div>
          <button className="primary" onClick={() => setLookup(null)}>Back to the story</button>
        </section>
      )}
    </main>
  );
}
