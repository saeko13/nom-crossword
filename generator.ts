import type { Entry } from "./data";
export type Word = Entry & { row: number; col: number; across: boolean; num: number };
export type Puzzle = { words: Word[]; rows: number; cols: number };

function layout(entries: Entry[]) {
  const g = new Map<string, string>(), used = new Map<string, boolean[]>(), out: Word[] = [];
  const at = (r: number, c: number) => g.get(r + "," + c);
  const fits = (s: string, r: number, c: number, a: boolean) => {
    const dr = a ? 0 : 1, dc = a ? 1 : 0; let cross = 0;
    if (at(r - dr, c - dc) || at(r + dr * s.length, c + dc * s.length)) return 0;
    for (let i = 0; i < s.length; i++) {
      const y = r + dr * i, x = c + dc * i, v = at(y, x);
      if (v) { if (v !== s[i] || used.get(y + "," + x)![+a]) return 0; cross++; }
      else if (at(y + dc, x + dr) || at(y - dc, x - dr)) return 0;
    }
    return cross;
  };
  const put = (e: Entry, r: number, c: number, a: boolean) => {
    [...e.answer].forEach((ch, i) => {
      const k = (r + (a ? 0 : i)) + "," + (c + (a ? i : 0));
      g.set(k, ch); const u = used.get(k) || [false, false]; u[+a] = true; used.set(k, u);
    });
    out.push({ ...e, row: r, col: c, across: a, num: 0 });
  };
  for (const e of entries) {
    const s = e.answer.trim();
    if (!out.length) { put(e, 0, 0, true); continue; }
    let best: [number, number, number, boolean] | null = null;
    g.forEach((ch, k) => {
      const [y, x] = k.split(",").map(Number);
      [...s].forEach((l, i) => { if (l === ch) for (const a of [true, false]) {
        const r = a ? y : y - i, c = a ? x - i : x, n = fits(s, r, c, a);
        const score = n * 100 - Math.abs(r) - Math.abs(c);
        if (n && (!best || score > best[0])) best = [score, r, c, a];
      }});
    });
    if (best) { const [, r, c, a] = best as [number, number, number, boolean]; put(e, r, c, a); }
  }
  return out;
}

// AI холбох цэг: сурах бичгээс гарсан Entry[] жагсаалтыг энд өгнө
export function generatePuzzle(entries: Entry[]): Puzzle {
  let best: Word[] = [], bestScore = -Infinity;
  for (let t = 0; t < 60; t++) {
    const list = entries.map(e => ({ ...e, answer: e.answer.trim() })).sort(() => Math.random() - 0.5).slice(0, 9);
    const words = layout(list);
    const r0 = Math.min(...words.map(w => w.row)), c0 = Math.min(...words.map(w => w.col));
    words.forEach(w => { w.row -= r0; w.col -= c0; });
    const rows = Math.max(...words.map(w => w.row + (w.across ? 1 : w.answer.length)));
    const cols = Math.max(...words.map(w => w.col + (w.across ? w.answer.length : 1)));
    const score = words.length * 100 - rows - cols * 3;
    if (score > bestScore) { best = words; bestScore = score; }
  }
  best.sort((a, b) => a.row - b.row || a.col - b.col);
  let n = 0, last = "";
  best.forEach(w => { const k = w.row + "," + w.col; if (k !== last) n++; last = k; w.num = n; });
  return { words: best,
    rows: Math.max(...best.map(w => w.row + (w.across ? 1 : w.answer.length))),
    cols: Math.max(...best.map(w => w.col + (w.across ? w.answer.length : 1))) };
}
