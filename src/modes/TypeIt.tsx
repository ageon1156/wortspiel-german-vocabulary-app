import { useLayoutEffect, useRef, useState } from "react";
import { checkAnswer, typeLabel, type Verdict } from "../lib/answer";
import type { Word } from "../lib/words";
import { Picture } from "../ui";

interface Props {
  word: Word; prompt: "english" | "picture"; answered: boolean;
  onAnswer: (v: Verdict, reason: string, typed: string) => void;
}

export function TypeIt({ word, prompt, answered, onAnswer }: Props) {
  const [text, setText] = useState("");
  const [nudge, setNudge] = useState("");
  const [hint, setHint] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (caret.current === null) return;
    input.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [text]);

  const insert = (c: string) => {
    const el = input.current!;
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? start;
    const before = text.slice(0, start);
    // A noun starts right after its article, so give it a capital.
    const char = /^(der|die|das) $/i.test(before) && c !== "ß" ? c.toUpperCase() : c;
    caret.current = start + 1;
    setText(before + char + text.slice(end));
    el.focus();
  };

  const submit = () => {
    const r = checkAnswer(text, word);
    if (r.verdict === "nudge") {
      setNudge(r.reason);
      input.current?.focus();
    } else onAnswer(r.verdict, r.reason, text.trim());
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!answered) submit(); }}>
      <h1 className="ask">{word.article ? "Type it in German with der, die or das" : "Type it in German"}</h1>
      <div className="prompt stack">
        {prompt === "picture" && <Picture word={word} />}
        <p className={prompt === "picture" ? "medium" : "big"}>{word.english}</p>
        {!word.article && <p className="muted">{typeLabel(word)}</p>}
      </div>
      <input ref={input} id="answer" className="answer" lang="de" value={text} disabled={answered} autoFocus
        aria-label="Your answer in German" aria-describedby="nudge" enterKeyHint="done"
        autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false}
        onChange={(e) => { setText(e.target.value); setNudge(""); }} />
      <div className="keys">
        {["ä", "ö", "ü", "ß"].map((c) => (
          <button key={c} type="button" disabled={answered}
            onPointerDown={(e) => e.preventDefault()} onClick={() => insert(c)}>{c}</button>
        ))}
        <button type="button" className="hint" disabled={answered || hint}
          onPointerDown={(e) => e.preventDefault()} onClick={() => setHint(true)}>Hint</button>
      </div>
      <p id="nudge" className="nudge" role="status">
        {nudge || (hint ? `The word starts with “${word.german[0]}” and has ${word.german.length} letters.` : "")}
      </p>
      {!answered && <button className="primary">Check</button>}
    </form>
  );
}
