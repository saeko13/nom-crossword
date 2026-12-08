import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { CHAPTERS, Chapter } from "./data";
import { generatePuzzle, Puzzle } from "./generator";
import { Game, btn } from "./Game";

function App() {
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [lists, setLists] = useState<Record<number, Puzzle[]>>({});
  const [playing, setPlaying] = useState<number | null>(null);
  const list = chapter ? lists[chapter.id] || [] : [];
  const add = (c: Chapter) => setLists(l => ({ ...l, [c.id]: [...(l[c.id] || []), generatePuzzle(c.words)] }));
  const open = (c: Chapter) => { setChapter(c); setPlaying(null); if (!lists[c.id]) add(c); };

  return <main className="max-w-5xl mx-auto p-4 sm:p-8">
    {!chapter ? <>
      <header className="py-8">
        <div className="flex gap-1 mb-4" aria-hidden="true">{[..."НОМ"].map(c => <span key={c} className="w-12 h-12 grid place-items-center bg-amber-400 text-slate-900 border-2 border-indigo-900 rounded font-black text-2xl">{c}</span>)}</div>
        <h1 className="text-4xl sm:text-5xl font-black">Номын үгийн сүлжээ</h1>
        <p className="mt-2 text-lg">Номоо судалж, мэдлэгээ үгийн сүлжээгээр сорь</p>
        <p className="mt-1 opacity-70">Нийгэм судлал X</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CHAPTERS.map(c => <button key={c.id} onClick={() => open(c)} className="text-left rounded-2xl border-2 border-indigo-900 bg-white text-slate-900 p-5 hover:bg-amber-100 focus:ring-4 focus:ring-amber-400">
          <div className="text-4xl mb-3">{c.icon}</div><h2 className="text-xl font-extrabold">{c.id}. {c.title}</h2></button>)}
      </div>
    </> : <>
      <button className="underline font-bold mb-4" onClick={() => playing === null ? setChapter(null) : setPlaying(null)}>{playing === null ? "Нүүр хуудас" : "Бүлэг рүү буцах"}</button>
      <h1 className="text-3xl font-black mb-4">{chapter.id}. {chapter.title}</h1>
      <button className={btn + " mb-4"} onClick={() => { add(chapter); setPlaying(null); }}>Шинэ сүлжээ үүсгэх</button>
      {playing === null ? list.map((p, i) => <div key={i} className="flex justify-between items-center gap-3 rounded-2xl bg-white text-slate-900 border-2 border-indigo-900 p-4 mb-3">
        <span><b>Сүлжээ {i + 1}</b><br />{p.words.length} үг, жишээ өгөгдөл</span>
        <button className={btn} onClick={() => setPlaying(i)}>Тоглох</button></div>)
        : <Game key={chapter.id + "-" + playing} puzzle={list[playing]} />}
    </>}
  </main>;
}
createRoot(document.getElementById("root")!).render(<App />);
