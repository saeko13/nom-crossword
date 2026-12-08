
const ts = require('typescript');
const fs = require('fs');
const path = require('path');

const files = ['data.ts', 'generator.ts', 'Game.tsx', 'App.tsx'];

const src = files.map(f =>
  fs.readFileSync(path.join(__dirname, 'src', f), 'utf8')
    .replace(/^import .*$/gm, '')
    .replace(/^export\s+/gm, '')
).join('\n');

const js = ts.transpileModule(
  'const {useState,useEffect,useRef}=React;\n' +
  'const {createRoot}=ReactDOM;\n' + src,
  {
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.React
    },
    fileName: 'app.tsx'
  }
).outputText;

const html = `<!doctype html>
<html lang="mn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nom Crossword</title>
<script src="https://cdn.tailwindcss.com/3.4.17"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js"></script>
<style>
body {
  font-family: Nunito, system-ui, sans-serif;
}
</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>`;

const out = path.join(__dirname, 'dist');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);

console.log('Build successful!');
