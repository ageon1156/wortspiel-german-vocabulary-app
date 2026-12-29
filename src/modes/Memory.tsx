import { useEffect, useMemo, useState } from "react";
import { boardWords } from "../lib/session";
import { speak } from "../lib/speech";
import { dayKey } from "../lib/srs";
import { finishRound, getProgress } from "../lib/store";
import { full, shuffle, type Level } from "../lib/words";
import { Combo, Results, useScore } from "../score";
import { Full, LastMatch, Picture, type Last } from "../ui";

const SIZES = [6, 8, 10];
interface Props { level: Level; topic: string | null; onExit: () => void }

export function Memory({ level, topic, onExit }: Props) {
  const [stage, setStage] = useState({ size: 0, game: 0 });
  return <Board key={stage.game} pairs={SIZES[stage.size]} level={level} topic={topic} onExit={onExit}
    bigger={SIZES[stage.size + 1]}
    onNext={(up) => setStage((s) => ({ size: up ? s.size + 1 : s.size, game: s.game + 1 }))} />;
}

function Board({ pairs, level, topic, bigger, onNext, onExit }: {
  pairs: number; level: Level; topic: string | null; bigger?: number; onNext: (bigger: boolean) => void; onExit: () => void;
}) {
  const [words] = useState(() => boardWords(pairs, true, level, topic, getProgress().cards, dayKey()));
  const cards = useMemo(() => shuffle(words.flatMap((word) => [{ word, side: "picture" }, { word, side: "word" }])), [words]);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [tries, setTries] = useState(0);
  const [last, setLast] = useState<Last | null>(null);
  const [done, setDone] = useState(false);
  const score = useScore();

  // Two cards that don't match turn back by themselves.
  useEffect(() => {
    if (open.length < 2) return;
    const t = setTimeout(() => setOpen([]), 1400);
    return () => clearTimeout(t);
  }, [open]);

  const flip = (i: number) => {
    const { word, side } = cards[i];
    if (open.length === 1 && open[0] === i) return;
    if (side === "word") speak(full(word));
    if (open.length !== 1) return setOpen([i]); // also closes two open cards early
    setTries(tries + 1);
    const first = cards[open[0]].word;
    if (first.id !== word.id) {
      setOpen([open[0], i]);
      return setLast(null);
    }
    setOpen([]);
    setFound([...found, word.id]);
    score.add("memory", word, "correct");
    setLast({ word, ok: true, note: "A pair" });
  };

  if (done)
    return <Results title={`${pairs} pairs found`} note={`It took you ${tries} tries.`} score={score} actions={<>
      {bigger && <button className="primary" onClick={() => onNext(true)}>Next: {bigger} pairs</button>}
      <button className={bigger ? "secondary" : "primary"} onClick={() => onNext(false)}>Play {pairs} pairs again</button>
      <button className="secondary" onClick={onExit}>Back to start</button>
    </>} />;

  return (
    <main className="screen board">
      <header className="bar">
        <button className="close" onClick={onExit} aria-label="Leave this round">✕</button>
        <div className="track" role="progressbar" aria-label="Pairs found" aria-valuenow={found.length} aria-valuemin={0} aria-valuemax={pairs}>
          <div style={{ width: `${(found.length / pairs) * 100}%` }} />
        </div>
        <span className="count">{found.length}/{pairs}</span>
      </header>
      <div className="askrow"><h1 className="ask">Find the pairs</h1><Combo n={score.combo} /></div>
      <div className={`memory pairs-${pairs}`}>
        {cards.map(({ word, side }, i) => {
          const matched = found.includes(word.id);
          const up = matched || open.includes(i);
          return (
            <button key={i} type="button" className={`card ${up ? "up" : ""} ${matched ? "matched" : ""}`} disabled={matched}
              aria-label={up ? (side === "word" ? full(word) : `Card ${i + 1}, a picture`) : `Card ${i + 1}, face down`} onClick={() => flip(i)}>
              {up && (side === "word" ? <Full word={word} /> : <Picture word={word} />)}
            </button>
          );
        })}
      </div>
      {found.length === pairs && (
        <button className="primary" autoFocus onClick={() => { finishRound(); setDone(true); }}>Finish</button>
      )}
      <LastMatch last={last} empty="Turn over two cards. Match each picture with its German word." />
    </main>
  );
}
