import { useEffect, useRef, useState } from "react";
import type { Verdict } from "./lib/answer";
import { BOSS_QUESTIONS, retryQuestion, type Question, type RoundMode } from "./lib/session";
import { speak } from "./lib/speech";
import { BOSS_BONUS, finishRound, getProgress, type Gain } from "./lib/store";
import { full } from "./lib/words";
import { ArticleRace } from "./modes/ArticleRace";
import { EinGap } from "./modes/EinGap";
import { Meaning } from "./modes/Meaning";
import { PictureMatch } from "./modes/PictureMatch";
import { Reading, StoryGap } from "./modes/StoryQuiz";
import { SentenceBuilder } from "./modes/SentenceBuilder";
import { TypeIt } from "./modes/TypeIt";
import { Combo, Results, useScore } from "./score";
import { Picture, WordCard } from "./ui";

export const RACE_SECONDS = 45;
export const BOSS_GOAL = 8;
interface Answer { verdict: Verdict; reason: string; picked: string; gain: Gain }

export function Round({ mode, first, story, onExit, onAgain }: {
  mode: RoundMode; first: Question[]; story?: string; onExit: () => void; onAgain?: () => void;
}) {
  const [queue, setQueue] = useState(first);
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [done, setDone] = useState(false);
  const [left, setLeft] = useState(RACE_SECONDS);
  const score = useScore();
  const oldBest = useRef(getProgress().bestRace);
  const answeredAt = useRef(0);
  const race = mode === "race";
  const boss = mode === "boss";
  const q = queue[i];

  // The race clock only runs while you're thinking, so there's time to read each answer.
  useEffect(() => {
    if (!race || answer || done) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 0.1)), 100);
    return () => clearInterval(t);
  }, [race, answer, done]);

  const finish = () => {
    setDone(true);
    const { right } = score.now.current;
    finishRound({ race: race ? right : 0, bossWon: boss && right >= BOSS_GOAL, story });
  };
  useEffect(() => {
    if (race && left <= 0 && !done && !answer) finish();
  });

  const onAnswer = (verdict: Verdict, reason: string, picked: string) => {
    if (answer || done) return;
    answeredAt.current = Date.now();
    setAnswer({ verdict, reason, picked, gain: score.add(q.kind, q.word, verdict, { isNew: q.isNew }) });
    if (verdict === "wrong" && !race && !boss && !q.isNew) {
      // Come back to it later in this round, at most twice. New words are typed later anyway.
      const seen = queue.filter((x) => x.word.id === q.word.id && x.kind === q.kind).length;
      if (seen < 3) setQueue((all) => [...all, retryQuestion(q)]);
    }
    if (getProgress().autoSpeak && q.kind !== "reading")
      speak(q.kind === "sentence" ? q.word.example : q.kind === "ein" || q.kind === "gap" ? q.item.before + q.item.gap + q.item.after : full(q.word));
  };

  const next = () => {
    if (Date.now() - answeredAt.current < 250) return; // a held Enter key must not skip the answer
    setAnswer(null);
    if (i + 1 >= queue.length || (race && left <= 0)) finish();
    else setI(i + 1);
    window.scrollTo(0, 0);
  };

  if (done) {
    const { right, graded } = score;
    const won = boss && right >= BOSS_GOAL;
    const title = race ? `${right} right in ${RACE_SECONDS} seconds`
      : boss ? (won ? "You beat the boss! 🏆" : "The boss got away") : mode === "story" ? "Chapter finished" : "Round finished";
    const note = race
      ? right > oldBest.current ? "A new personal best." : `Your best is ${oldBest.current}.`
      : boss ? `${right} of ${BOSS_QUESTIONS} right. ${won ? `That includes a ${BOSS_BONUS} XP win bonus.` : `You need ${BOSS_GOAL} to win.`}`
      : graded > 0 ? `${right} of ${graded} answers right.` : undefined;
    return (
      <Results title={title} note={note} score={score} bonus={won ? BOSS_BONUS : 0} actions={<>
        {onAgain && <button className="primary" onClick={onAgain}>Play again</button>}
        <button className={onAgain ? "secondary" : "primary"} onClick={onExit}>{mode === "story" ? "Back to the chapters" : "Back to start"}</button>
      </>} />
    );
  }

  const key = `${i}-${q.word.id}`;
  const picked = answer?.picked ?? null;
  const share = race ? left / RACE_SECONDS : boss ? 1 - score.right / BOSS_GOAL : (i + (answer ? 1 : 0)) / queue.length;
  const percent = Math.max(0, Math.round(share * 100));

  return (
    <main className={`screen ${answer ? "has-sheet" : ""} ${boss ? "boss" : ""}`}>
      <header className="bar">
        <button className="close" onClick={onExit} aria-label="Leave this round">✕</button>
        {boss && <span className={`pic bossface ${answer?.verdict === "correct" ? "hit" : ""}`} aria-hidden="true">{percent ? "🐲" : "😵"}</span>}
        <div className="track" role="progressbar" aria-label={race ? "Time left" : boss ? "Boss strength" : "Progress"}
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <div style={{ width: `${percent}%` }} />
        </div>
        <span className="count">{race ? `${Math.ceil(left)}s` : `${i + 1}/${queue.length}`}</span>
      </header>
      {q.isNew ? <p className="newtag">New word{q.kind !== "intro" && ": have a guess, it doesn't count yet"}</p> : !answer && <Combo n={score.combo} />}

      {q.kind === "intro" && (
        <>
          <h1 className="ask">Meet this word</h1>
          <WordCard word={q.word} />
          <button className="primary" onClick={() => {
            score.add("intro", q.word, "correct", { isNew: true });
            answeredAt.current = 0;
            next();
          }}>Got it</button>
        </>
      )}
      {(q.kind === "pick-picture" || q.kind === "pick-word") && <PictureMatch key={key} q={q} picked={picked} onAnswer={onAnswer} />}
      {q.kind === "meaning" && <Meaning key={key} word={q.word} options={q.options} picked={picked} onAnswer={onAnswer} />}
      {q.kind === "article" && <ArticleRace key={key} word={q.word} picked={picked} onAnswer={onAnswer} />}
      {q.kind === "ein" && <EinGap key={key} word={q.word} item={q.item} picked={picked} onAnswer={onAnswer} />}
      {q.kind === "gap" && <StoryGap key={key} item={q.item} picked={picked} onAnswer={onAnswer} />}
      {q.kind === "reading" && <Reading key={key} item={q.item} picked={picked} onAnswer={onAnswer} />}
      {q.kind === "sentence" && <SentenceBuilder key={key} word={q.word} item={q.item} answered={!!answer} onAnswer={onAnswer} />}
      {q.kind === "type" && <TypeIt key={key} word={q.word} prompt={q.prompt} answered={!!answer} onAnswer={onAnswer} />}

      {answer && (
        <section className={`sheet ${answer.verdict}`} role="status">
          <div className="verdict">
            <span className="mark" aria-hidden="true">{{ correct: "✓", almost: "≈", wrong: "✗" }[answer.verdict]}</span>
            <strong>{{ correct: "Correct", almost: "Almost", wrong: "Not quite" }[answer.verdict]}</strong>
            {answer.gain.xp > 0 && <span className="xp">+{answer.gain.xp}{answer.gain.bonus > 0 && ` +${answer.gain.bonus} combo`} XP</span>}
          </div>
          {(q.kind === "type" || q.kind === "sentence") && answer.verdict !== "correct" && <p>You wrote: <s lang="de">{answer.picked}</s></p>}
          {answer.reason && <p className="reason">{answer.reason}</p>}
          {q.kind === "sentence" && <p className="solution" lang="de">{q.word.example}</p>}
          <div className="sheet-word">
            <Picture word={q.word} />
            <WordCard word={q.word} example={q.kind !== "sentence"} />
          </div>
          <button className="primary" autoFocus onClick={next}>Continue</button>
        </section>
      )}
    </main>
  );
}
