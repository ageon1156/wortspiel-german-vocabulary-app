import { useLayoutEffect, useRef, useState } from "react";
import { shuffle, type Word } from "../lib/words";
import { Full, Picture } from "../ui";

type Side = "left" | "right";
interface Pick { side: Side; id: string }
interface Line { x1: number; y1: number; x2: number; y2: number }

/**
 * Two columns to pair up, by dragging a line or by tapping both sides.
 * The parent hears about each try, always with the word on the German side.
 */
export function PairBoard({ words, left, right, onPair }: {
  words: Word[]; left: "picture" | "german"; right: "german" | "english";
  onPair: (german: Word, ok: boolean, other: Word, remaining: number) => void;
}) {
  const [columns] = useState(() => ({ left: shuffle(words), right: shuffle(words) }));
  const [done, setDone] = useState<string[]>([]);
  const [selected, setSelected] = useState<Pick | null>(null);
  const [miss, setMiss] = useState<{ left: string; right: string } | null>(null);
  const [drag, setDrag] = useState<Line | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const board = useRef<HTMLDivElement>(null);
  const start = useRef<{ pick: Pick; x: number; y: number; moved: boolean } | null>(null);

  const el = (side: Side, id: string) => board.current?.querySelector<HTMLElement>(`[data-side=${side}][data-id="${id}"]`);
  const edge = (side: Side, id: string) => {
    const b = board.current!.getBoundingClientRect();
    const r = el(side, id)!.getBoundingClientRect();
    return { x: (side === "left" ? r.right : r.left) - b.left, y: r.top + r.height / 2 - b.top };
  };

  // Redraw finished lines when the layout changes, e.g. when the phone is turned.
  useLayoutEffect(() => {
    const draw = () => setLines(done.map((id) => {
      const a = edge("left", id), b = edge("right", id);
      return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    }));
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(board.current!);
    return () => ro.disconnect();
  }, [done]);

  const pair = (a: Pick, b: Pick) => {
    const l = a.side === "left" ? a.id : b.id;
    const r = a.side === "left" ? b.id : a.id;
    const german = words.find((w) => w.id === (left === "german" ? l : r))!;
    const other = words.find((w) => w.id === (left === "german" ? r : l))!;
    setSelected(null);
    if (l === r) {
      setMiss(null);
      setDone([...done, l]);
      onPair(german, true, other, words.length - done.length - 1);
    } else {
      setMiss({ left: l, right: r });
      onPair(german, false, other, words.length - done.length);
    }
  };

  const tap = (p: Pick) => {
    if (done.includes(p.id)) return;
    setMiss(null);
    if (selected && selected.side !== p.side) pair(selected, p);
    else setSelected(selected?.id === p.id && selected.side === p.side ? null : p);
  };

  const pickAt = (x: number, y: number): Pick | null => {
    const t = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-side]");
    return t && board.current!.contains(t) ? { side: t.dataset.side as Side, id: t.dataset.id! } : null;
  };

  const item = (side: Side, w: Word) => {
    const show = side === "left" ? left : right;
    const state = done.includes(w.id) ? "is-done"
      : miss?.[side] === w.id ? "is-wrong"
      : selected?.side === side && selected.id === w.id ? "is-picked" : "";
    return (
      <button key={w.id} type="button" className={`option ${show} ${state}`} data-side={side} data-id={w.id}
        disabled={done.includes(w.id)} aria-pressed={state === "is-picked"}
        aria-label={show === "picture" ? `Picture ${columns.left.indexOf(w) + 1}` : undefined}
        onClick={(e) => e.detail === 0 && tap({ side, id: w.id }) /* keyboard; taps arrive as pointer events */}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          start.current = { pick: { side, id: w.id }, x: e.clientX, y: e.clientY, moved: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s) return;
          if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 10) return;
          if (!s.moved) { setMiss(null); setSelected(s.pick); }
          s.moved = true;
          const b = board.current!.getBoundingClientRect();
          const from = edge(side, w.id);
          setDrag({ x1: from.x, y1: from.y, x2: e.clientX - b.left, y2: e.clientY - b.top });
        }}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          setDrag(null);
          if (!s) return;
          if (!s.moved) return tap(s.pick);
          const target = pickAt(e.clientX, e.clientY);
          if (target && target.side !== s.pick.side && !done.includes(target.id)) pair(s.pick, target);
          else setSelected(null);
        }}
        onPointerCancel={() => { start.current = null; setDrag(null); setSelected(null); }}>
        {show === "picture" ? <Picture word={w} /> : show === "german" ? <Full word={w} /> : w.english}
      </button>
    );
  };

  return (
    <div ref={board} className={`pairs ${left}`}>
      <div className="column">{columns.left.map((w) => item("left", w))}</div>
      <div className="column">{columns.right.map((w) => item("right", w))}</div>
      <svg className="lines" aria-hidden="true">
        {lines.map((l, i) => <line key={i} {...l} />)}
        {drag && <line className="dragging" {...drag} />}
      </svg>
    </div>
  );
}
