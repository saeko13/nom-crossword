const ts=require('/home/claude/.npm-global/lib/node_modules/typescript'),fs=require('fs');
const src=['data.ts','generator.ts','Game.tsx','App.tsx'].map(f=>fs.readFileSync('src/'+f,'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n');
const js=ts.transpileModule('const {useState,useEffect,useRef}=React; const {createRoot}=ReactDOM;\n'+src,{compilerOptions:{target:99,jsx:2},fileName:'a.tsx'}).outputText;
fs.writeFileSync('/mnt/user-data/outputs/nom-crossword.html',`<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Nom Crossword</title>
<meta name="claude:search" content="Mongolian crossword puzzle game for 10th grade Social Studies. Pick one of six chapters, generate intersecting crosswords and solve them with timer, score and hints.">
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;900&display=swap" rel="stylesheet">
<script src="https://cdn.tailwindcss.com/3.4.17"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js"></script>
<style>:root{box-sizing:border-box;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px);--bg:#eef0ff;--fg:#1e1b4b}@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#17153a;--fg:#eef0ff}}:root[data-theme=dark]{--bg:#17153a;--fg:#eef0ff}body{background:var(--bg);color:var(--fg);font-family:Nunito,system-ui,sans-serif}</style></head><body><div id="root"></div><script>${js}</script></body></html>`);
