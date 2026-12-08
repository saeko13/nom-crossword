import React, { useState, useEffect, useRef } from "react";
import type { Puzzle, Word } from "./generator";

const keys = (w: Word) => [...w.answer].map((_, i) => (w.row + (w.across ? 0 : i)) + "," + (w.col + (w.across ? i : 0)));
export const btn = "rounded-xl px-4 py-2 font-bold bg-indigo-700 text-white hover:bg-indigo-800 focus:outline-none focus:ring-4 focus:ring-amber-400";

export function Game({ puzzle }: { puzzle: Puzzle }) {
  const sol: Record<string, string> = {};
  puzzle.words.forEach(w => keys(w).forEach((k, i) => sol[k] = w.answer[i]));
  const [fill, setFill] = useState<Record<string, string>>({});
  const [wi, setWi] = useState(0);
  const [pos, setPos] = useState(0);
  const [checked, setChecked] = useState(false);
  const [hints, setHints] = useState<string[]>([]);
  const [sec, setSec] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const word = puzzle.words[wi], active = keys(word), cur = active[pos];
  const total = Object.keys(sol).length;
  const right = Object.keys(sol).filter(k => fill[k] === sol[k]).length;
  const done = right === total;
  const score = Math.max(0, right * 10 - hints.length * 15);

  useEffect(() => { if (done) return; const t = setInterval(() => setSec(s => s + 1), 1000); return () => clearInterval(t); }, [done]);

  const focus = () => input.current?.focus({ preventScroll: true });
  const select = (i: number, p = 0) => { setWi(i); setPos(p); focus(); };
  const clickCell = (k: string) => {
    const found = puzzle.words.map((w, i) => ({ i, p: keys(w).indexOf(k) })).filter(x => x.p >= 0);
    const next = k === cur ? found.find(x => x.i !== wi) || found[0] : found.find(x => x.i === wi) || found[0];
    select(next.i, next.p);
  };
  const type = (ch: string) => {
    if (done || !/^[А-ЯЁӨҮ]$/.test(ch)) return;
    if (!hints.includes(cur)) setFill(f => ({ ...f, [cur]: ch }));
    setChecked(false); setPos(Math.min(pos + 1, active.length - 1));
  };
  const erase = () => {
    if (done) return;
    const p = fill[cur] ? pos : Math.max(0, pos - 1), k = active[p];
    if (!hints.includes(k)) setFill(f => ({ ...f, [k]: "" }));
    setPos(p);
  };
  const hint = () => {
    const k = sol[cur] !== fill[cur] ? cur : active.find(x => fill[x] !== sol[x]);
    if (!k) return;
    setFill(f => ({ ...f, [k]: sol[k] })); setHints(h => [...h, k]); focus();
  };
  const reset = () => { setFill({}); setHints([]); setSec(0); setChecked(false); select(0); };
  const time = Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");

  return <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
    <div className="min-w-0">
      <div className="flex justify-between font-bold mb-3"><span>⏱ {time}</span><span>⭐ Оноо: {score}</span></div>
      {done && <div role="status" className="mb-3 rounded-xl bg-emerald-600 text-white p-4 font-bold">🎉 Баяр хүргэе! Бүх хариулт зөв. Хугацаа {time}, оноо {score}.</div>}
      <p className="mb-3 rounded-xl bg-amber-200 text-slate-900 p-3 font-bold">{word.num}. {word.across ? "Хөндлөн" : "Босоо"}: {word.clue} ({word.answer.length} үсэг)</p>
      <input ref={input} aria-label="Үсэг бичих" value="" autoComplete="off" className="fixed opacity-0 w-px h-px top-1/2 left-0"
        onChange={e => type(e.target.value.slice(-1).toUpperCase())}
        onKeyDown={e => { if (e.key === "Backspace") erase();
          const d = ({ ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 } as Record<string, number>)[e.key];
          if (d) setPos(Math.max(0, Math.min(active.length - 1, pos + d)));
          if (e.key === "Enter") select((wi + 1) % puzzle.words.length); }} />
      <div className="overflow-x-auto p-1">
        <div className="grid gap-0.5 mx-auto" style={{ gridTemplateColumns: `repeat(${puzzle.cols}, minmax(1.6rem, 2.5rem))`, width: "max-content", maxWidth: "100%" }}>
          {Array.from({ length: puzzle.rows * puzzle.cols }, (_, n) => {
            const k = Math.floor(n / puzzle.cols) + "," + (n % puzzle.cols);
            if (!sol[k]) return <div key={k} />;
            const num = puzzle.words.find(w => w.row + "," + w.col === k)?.num;
            const bg = k === cur ? "bg-amber-400" : checked && fill[k] ? (fill[k] === sol[k] ? "bg-emerald-300" : "bg-rose-300") : active.includes(k) ? "bg-amber-100" : "bg-white";
            return <button key={k} onClick={() => clickCell(k)} aria-label={`Нүд ${k} ${fill[k] || "хоосон"}`} className={`relative aspect-square border-2 border-indigo-900 rounded font-extrabold text-slate-900 ${bg}`}>
              <span className="absolute top-0 left-0.5 text-[9px] leading-3">{num}</span>{fill[k]}</button>;
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 my-4">
        <button className={btn} onClick={() => setChecked(true)}>Шалгах</button>
        <button className={btn} onClick={hint} disabled={done}>Сэжүүр (−15)</button>
        <button className={btn} onClick={reset}>Дахин эхлүүлэх</button>
      </div>
      {checked && !done && <p role="status" className="mb-3">{right}/{total} нүд зөв байна.</p>}
      <div className="flex flex-wrap gap-1 justify-center">
        {[..."ФЦУЖЭНГШҮЗКЪЕЩЙЫБӨАХРОЛДПЯЧЁСМИТЬВЮ"].map(c => <button key={c} onClick={() => type(c)} className="w-8 h-10 rounded-lg bg-white text-slate-900 border border-slate-300 font-bold">{c}</button>)}
        <button onClick={erase} aria-label="Устгах" className="w-14 h-10 rounded-lg bg-slate-300 text-slate-900">⌫</button>
      </div>
    </div>
    <div>
      {[true, false].map(a => <section key={String(a)} className="mb-4">
        <h3 className="text-xl font-extrabold mb-2">{a ? "Хөндлөн" : "Босоо"}</h3>
        {puzzle.words.map((w, i) => w.across === a && <button key={i} onClick={() => select(i)} className={`block w-full text-left rounded-lg p-2 ${i === wi ? "bg-amber-200 text-slate-900" : ""}`}><b>{w.num}.</b> {w.clue} ({w.answer.length})</button>)}
      </section>)}
    </div>
  </div>;
}
