import { useEffect, useRef, useState } from "react";
import { boardWords } from "../lib/session";
import { speak } from "../lib/speech";
import { dayKey } from "../lib/srs";
import { finishRound, getProgress } from "../lib/store";
import { full, type Level, type Word } from "../lib/words";
import { Combo, Results, useScore } from "../score";
import { LastMatch, type Last } from "../ui";
import { PairBoard } from "./PairBoard";

export const MATCH_SECONDS = 60;
const PAIRS = 5;
const READING_MS = 2000;
interface Props { level: Level; topic: string | null; onExit: () => void; onAgain: () => void }

export function WordMatch({ level, topic, onExit, onAgain }: Props) {
  const [board, setBoard] = useState(0);
  const [words, setWords] = useState(() => boardWords(PAIRS, false, level, topic, getProgress().cards, dayKey()));
  const used = useRef<string[]>([]);
  const [time, setTime] = useState(MATCH_SECONDS);
  const [last, setLast] = useState<Last | null>(null);
  const [done, setDone] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const oldBest = useRef(getProgress().bestMatch);
  const score = useScore();

  useEffect(() => {
    if (done || waiting) return;
    const t = setInterval(() => setTime((s) => Math.max(0, s - 0.1)), 100);
    return () => clearInterval(t);
  }, [done, waiting]);

  // After a mistake the clock waits two seconds, so there's time to read the correction.
  useEffect(() => {
    if (!last || last.ok) return;
    setWaiting(true);
    const t = setTimeout(() => setWaiting(false), READING_MS);
    return () => {
      clearTimeout(t);
      setWaiting(false);
    };
  }, [last]);

  useEffect(() => {
    if (time > 0 || done) return;
    setDone(true);
    finishRound({ match: score.now.current.right });
  });

  const onPair = (word: Word, ok: boolean, other: Word, remaining: number) => {
    if (done) return;
    score.add("match", word, ok ? "correct" : "wrong", { gaveAway: remaining === 0 });
    setLast({ word, ok, note: ok ? "Matched" : `${full(word)} means “${word.english}”, not “${other.english}”.` });
    if (ok && getProgress().autoSpeak) speak(full(word));
    if (remaining === 0) {
      const seen = [...used.current, ...words.map((w) => w.id)];
      // Start over once most words of this pool have been shown.
      used.current = seen.length >= (topic ? 15 : 60) ? words.map((w) => w.id) : seen;
      setWords(boardWords(PAIRS, false, level, topic, getProgress().cards, dayKey(), used.current));
      setBoard((b) => b + 1);
    }
  };

  if (done)
    return <Results title={`${score.right} pairs in ${MATCH_SECONDS} seconds`} score={score}
      note={score.right > oldBest.current ? "A new personal best." : `Your best is ${oldBest.current}.`}
      actions={<>
        <button className="primary" onClick={onAgain}>Play again</button>
        <button className="secondary" onClick={onExit}>Back to start</button>
      </>} />;

  return (
    <main className="screen board">
      <header className="bar">
        <button className="close" onClick={onExit} aria-label="Leave this round">✕</button>
        <div className="track" role="progressbar" aria-label="Time left" aria-valuenow={Math.ceil(time)} aria-valuemin={0} aria-valuemax={MATCH_SECONDS}>
          <div style={{ width: `${(time / MATCH_SECONDS) * 100}%` }} />
        </div>
        <span className="count">{Math.ceil(time)}s</span>
      </header>
      <div className="askrow"><h1 className="ask">Match German and English</h1><Combo n={score.combo} /></div>
      <PairBoard key={board} words={words} left="german" right="english" onPair={onPair} />
      <LastMatch last={last} empty="Tap a German word, then its meaning. Dragging works too." />
    </main>
  );
}
