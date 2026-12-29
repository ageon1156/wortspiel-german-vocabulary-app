import { useEffect, useMemo, useState } from "react";
import { BOSS_GOAL, Round, RACE_SECONDS } from "./Round";
import { Settings } from "./Settings";
import {
  BOSS_QUESTIONS, buildBoss, buildDaily, buildPractice, dueWords, MAX_DUE, newWords,
  buildStoryQuiz,
  canPlay, type BoardMode, type Mode, type Question, type RoundMode,
} from "./lib/session";
import { currentStreak, dayKey, INTERVALS } from "./lib/srs";
import { couldNotSave, getProgress, setProgress, useProgress } from "./lib/store";
import { LEVELS, topicsOf, wordsOf } from "./lib/words";
import { STORIES, type Story } from "./lib/stories";
import { levelInfo, topicProgress } from "./lib/xp";
import { Connect } from "./modes/Connect";
import { Memory } from "./modes/Memory";
import { MATCH_SECONDS, WordMatch } from "./modes/WordMatch";
import { StoryList, StoryReader } from "./modes/Stories";
import { Picture } from "./ui";

type Screen =
  | { name: "home" } | { name: "settings" }
  | { name: "round"; mode: RoundMode; questions: Question[]; id: number; story?: string }
  | { name: "stories" } | { name: "story"; story: Story }
  | { name: "board"; mode: BoardMode; id: number };

const MODES: { mode: Exclude<Mode, "daily" | "boss" | "story">; title: string; text: string; sample: string }[] = [
  { mode: "picture", title: "Picture Match", text: "Picture to word, word to picture", sample: "🖼️" },
  { mode: "memory", title: "Memory Pairs", text: "Turn over cards, find the pairs", sample: "🃏" },
  { mode: "connect", title: "Connect", text: "Draw lines from picture to word", sample: "🔗" },
  { mode: "match", title: "Word Match", text: `German to English, ${MATCH_SECONDS} seconds`, sample: "⚡" },
  { mode: "race", title: "der/die/das Race", text: `The right article, ${RACE_SECONDS} seconds`, sample: "⏱️" },
  { mode: "type", title: "Type It", text: "Write the word with its article", sample: "⌨️" },
  { mode: "sentence", title: "Sentence Builder", text: "Tap the words into order", sample: "🧩" },
  { mode: "ein", title: "ein, eine, einen", text: "Fill the gap in a sentence", sample: "✏️" },
];

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [topic, setTopic] = useState<string | null>(null);

  // The phone's back button leaves a round instead of closing the app.
  useEffect(() => {
    const back = () => setScreen({ name: "home" });
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);
  const open = (s: Screen) => {
    if (screen.name === "home") history.pushState(null, "");
    setScreen(s);
    scrollTo(0, 0);
  };
  const exit = () => {
    setScreen({ name: "home" });
    history.back(); // undo the step added in open()
    scrollTo(0, 0);
  };

  const start = (mode: Exclude<Mode, "story">) => {
    const id = Date.now();
    if (mode === "memory" || mode === "connect" || mode === "match") return open({ name: "board", mode, id });
    const { cards, level } = getProgress();
    const words = wordsOf(level);
    const questions = mode === "daily" ? buildDaily(cards, dayKey(), words)
      : mode === "boss" ? buildBoss(cards, words)
      : buildPractice(mode, level, topic, cards, dayKey());
    if (questions.length) open({ name: "round", mode, questions, id });
  };

  if (screen.name === "stories")
    return <StoryList level={getProgress().level} onExit={exit} onOpen={(story) => open({ name: "story", story })} />;
  if (screen.name === "story")
    return <StoryReader story={screen.story} onExit={() => open({ name: "stories" })} onDone={() => open({
      name: "round", mode: "story", story: screen.story.id, id: Date.now(),
      questions: buildStoryQuiz(screen.story, getProgress().cards, dayKey()),
    })} />;
  if (screen.name === "settings") return <Settings onExit={exit} />;
  if (screen.name === "round")
    return <Round key={screen.id} mode={screen.mode} first={screen.questions} story={screen.story}
      onExit={screen.mode === "story" ? () => open({ name: "stories" }) : exit}
      onAgain={screen.mode === "daily" || screen.mode === "story" ? undefined : () => start(screen.mode as Exclude<Mode, "story">)} />;
  if (screen.name === "board") {
    const props = { level: getProgress().level, topic, onExit: exit, onAgain: () => start(screen.mode) };
    if (screen.mode === "memory") return <Memory key={screen.id} {...props} />;
    if (screen.mode === "connect") return <Connect key={screen.id} {...props} />;
    return <WordMatch key={screen.id} {...props} />;
  }
  return <Home topic={topic} setTopic={setTopic} start={start} openStories={() => open({ name: "stories" })} openSettings={() => open({ name: "settings" })} />;
}

function Home({ topic, setTopic, start, openStories, openSettings }: {
  topic: string | null; setTopic: (t: string | null) => void; start: (m: Exclude<Mode, "story">) => void; openStories: () => void; openSettings: () => void;
}) {
  const p = useProgress();
  const [today, setToday] = useState(dayKey());
  // An installed app can stay open overnight, so check the date when it comes back.
  useEffect(() => {
    const check = () => setToday(dayKey());
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);

  const words = useMemo(() => wordsOf(p.level), [p.level]);
  const due = useMemo(() => dueWords(p.cards, today, words), [p.cards, today, words]);
  const fresh = useMemo(() => newWords(p.cards, today, words), [p.cards, today, words]);
  const tiles = useMemo(
    () => [...due, ...fresh, ...words].filter((w) => w.image && !w.image.startsWith("icon:")).slice(0, 5),
    [due, fresh, words],
  );
  const known = words.filter((w) => p.cards[w.id]);
  const boxes = INTERVALS.map((_, i) => known.filter((w) => p.cards[w.id].box === i + 1).length);
  const streak = currentStreak(p.streak, today);
  const level = levelInfo(p.xp);
  const stories = STORIES.filter((s) => s.level === p.level);
  const nextStory = stories.find((s) => !p.storiesRead.includes(s.id));
  const nothing = due.length + fresh.length === 0;

  return (
    <main className="home">
      <section className="hero">
        <div className="hero-in">
          <header>
            <h1>Wortspiel</h1>
            <button className="gear" onClick={openSettings}>Settings</button>
          </header>
          <div className="levels" role="group" aria-label="Word list">
            {LEVELS.map((l) => {
              const waiting = dueWords(p.cards, today, wordsOf(l)).length;
              return (
                <button key={l} aria-pressed={p.level === l} onClick={() => {
                  if (topic && !topicsOf(l).includes(topic)) setTopic(null);
                  setProgress({ ...p, level: l });
                }}>
                  <b>{l}</b>{waiting > 0 && <span>{waiting} to review</span>}
                </button>
              );
            })}
          </div>
          <div className="tiles" aria-hidden="true">{tiles.map((w) => <span key={w.id}><Picture word={w} /></span>)}</div>
          <p className="today">
            {nothing ? "All done for today. Your next words come back tomorrow or later."
              : <><b>{Math.min(due.length, MAX_DUE)}</b> to review and <b>{fresh.length}</b> new {fresh.length === 1 ? "word" : "words"}</>}
          </p>
          <button className="primary" disabled={nothing} onClick={() => start("daily")}>{nothing ? "Finished" : "Start today's session"}</button>
          <div className="level">
            <p><b>Level {level.level}</b><span>{level.toNext} XP to level {level.level + 1}</span></p>
            <div className="track"><div style={{ width: `${level.share * 100}%` }} /></div>
          </div>
          <p className="stats"><span><b>{streak}</b> day streak</span><span><b>{p.xp}</b> XP</span><span><b>{known.length}</b> of {words.length} {p.level} words met</span></p>
        </div>
      </section>

      {couldNotSave() && <p className="warning" role="alert">This browser isn't letting the app save. Your progress will be lost when you close it.</p>}

      <section className="body">
        <h2>Learn with a story</h2>
        <button className="storybutton" onClick={openStories}>
          <span className="pic" aria-hidden="true">{(nextStory ?? stories[0]).image}</span>
          <span><b lang="de">{nextStory ? nextStory.title : "All chapters read"}</b><br />
            <span className="muted">{nextStory ? `Chapter ${stories.indexOf(nextStory) + 1} of ${stories.length}` : "Read them again any time"}</span></span>
        </button>

        <h2>Practise {p.level}</h2>
        <div className="topics" role="group" aria-label="Topic">
          {[null, ...topicsOf(p.level)].map((t) => {
            const share = Math.round(topicProgress(words.filter((w) => !t || w.topic === t), p.cards) * 100);
            return (
              <button key={t ?? "all"} aria-pressed={topic === t} onClick={() => setTopic(t)}>
                <span className="topicname"><span lang={t ? "de" : undefined}>{t ?? "All topics"}</span><span>{share}%</span></span>
                <span className="track"><span style={{ width: `${share}%` }} /></span>
              </button>
            );
          })}
        </div>
        <p className="muted">Pick a topic, then a game. A topic is full when all its words are in the last box.</p>
        <div className="modes">
          {MODES.map((m) => {
            const best = m.mode === "race" ? p.bestRace : m.mode === "match" ? p.bestMatch : 0;
            const playable = canPlay(m.mode, p.level, topic);
            return (
              <button key={m.mode} disabled={!playable} onClick={() => start(m.mode)}>
                <span className="pic" aria-hidden="true">{m.sample}</span>
                <b>{m.title}</b>
                <span className="muted">{playable ? <>{m.text}{best > 0 && `. Best: ${best}`}</> : "Not for this topic"}</span>
              </button>
            );
          })}
        </div>
        <button className="bossbutton" disabled={known.length < BOSS_QUESTIONS} onClick={() => start("boss")}>
          <span className="pic" aria-hidden="true">🐲</span>
          <span><b>Boss Round</b><br />
            {known.length < BOSS_QUESTIONS
              ? `Opens when you have met ${BOSS_QUESTIONS} ${p.level} words. ${BOSS_QUESTIONS - known.length} to go.`
              : `Your ${BOSS_QUESTIONS} weakest ${p.level} words. Get ${BOSS_GOAL} right to win.${p.bossWins ? ` Wins: ${p.bossWins}` : ""}`}</span>
        </button>

        <h2>Your {p.level} boxes</h2>
        <p className="muted">A right answer moves a word up. A wrong one sends it back to box 1.</p>
        <ol className="boxes">
          {boxes.map((n, i) => (
            <li key={i}><b>{n}</b><span>{INTERVALS[i] === 1 ? "1 day" : `${INTERVALS[i]} days`}</span></li>
          ))}
        </ol>
      </section>
    </main>
  );
}
