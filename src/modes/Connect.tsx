import { useState } from "react";
import { boardWords } from "../lib/session";
import { speak } from "../lib/speech";
import { dayKey } from "../lib/srs";
import { finishRound, getProgress } from "../lib/store";
import { full, type Level, type Word } from "../lib/words";
import { Combo, Results, useScore } from "../score";
import { LastMatch, type Last } from "../ui";
import { PairBoard } from "./PairBoard";

const BOARDS = 3;
const PAIRS = 5;
interface Props { level: Level; topic: string | null; onExit: () => void; onAgain: () => void }

export function Connect({ level, topic, onExit, onAgain }: Props) {
  const [board, setBoard] = useState(0);
  const [words, setWords] = useState(() => boardWords(PAIRS, true, level, topic, getProgress().cards, dayKey()));
  const [used, setUsed] = useState<string[]>([]);
  const [left, setLeft] = useState(PAIRS);
  const [last, setLast] = useState<Last | null>(null);
  const [done, setDone] = useState(false);
  const score = useScore();

  const onPair = (word: Word, ok: boolean, _: Word, remaining: number) => {
    // The last pair can't be wrong, so it earns XP but doesn't move the word up.
    score.add("connect", word, ok ? "correct" : "wrong", { gaveAway: remaining === 0 });
    setLeft(remaining);
    setLast({ word, ok, note: ok ? "Connected" : `${full(word)} means “${word.english}”, so it's another picture.` });
    if (ok && getProgress().autoSpeak) speak(full(word));
  };

  const next = () => {
    if (board + 1 === BOARDS) {
      finishRound();
      return setDone(true);
    }
    const seen = [...used, ...words.map((w) => w.id)];
    setUsed(seen);
    setWords(boardWords(PAIRS, true, level, topic, getProgress().cards, dayKey(), seen));
    setBoard(board + 1);
    setLeft(PAIRS);
    setLast(null);
  };

  if (done)
    return <Results title="All connected" score={score} actions={<>
      <button className="primary" onClick={onAgain}>Play again</button>
      <button className="secondary" onClick={onExit}>Back to start</button>
    </>} />;

  const found = board * PAIRS + PAIRS - left;
  return (
    <main className="screen board">
      <header className="bar">
        <button className="close" onClick={onExit} aria-label="Leave this round">✕</button>
        <div className="track" role="progressbar" aria-label="Progress" aria-valuenow={found} aria-valuemin={0} aria-valuemax={BOARDS * PAIRS}>
          <div style={{ width: `${(found / (BOARDS * PAIRS)) * 100}%` }} />
        </div>
        <span className="count">{board + 1}/{BOARDS}</span>
      </header>
      <div className="askrow"><h1 className="ask">Connect picture and word</h1><Combo n={score.combo} /></div>
      <PairBoard key={board} words={words} left="picture" right="german" onPair={onPair} />
      {left === 0 && <button className="primary" autoFocus onClick={next}>{board + 1 === BOARDS ? "Finish" : "Next board"}</button>}
      <LastMatch last={last} empty="Drag a line, or tap a picture and then its word." />
    </main>
  );
}
