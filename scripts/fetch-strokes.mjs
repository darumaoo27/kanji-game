// KanjiVG (CC BY-SA 3.0/4.0, http://kanjivg.tagaini.net) から筆順パスを取得し
// js/data/kanji-strokes.json を生成する。
// 実行: node scripts/fetch-strokes.mjs
import { writeFile } from 'node:fs/promises';
import { ALL_KANJI } from './kanji-list.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/';

function toHex(char) {
  return char.codePointAt(0).toString(16).padStart(5, '0');
}

async function fetchSvg(char, tries = 3) {
  const hex = toHex(char);
  const url = `${BASE}${hex}.svg`;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (i === tries - 1) throw err;
      await sleep(500 * (i + 1));
    }
  }
  return null;
}

// StrokePaths グループ内の <path d="..."/> をファイル出現順(=筆順)にすべて抽出する。
// KanjiVG のSVGではstrokeの<path>のみがこの属性を持つ(番号は<text>で別グループ)ため、
// 文書全体からdを持つpathを拾えば筆順どおりに得られる。
function extractStrokes(svgText) {
  const strokes = [];
  const re = /<path\b[^>]*\bd="([^"]+)"[^>]*\/?>/g;
  let m;
  while ((m = re.exec(svgText))) {
    strokes.push(m[1]);
  }
  return strokes;
}

async function main() {
  const results = [];
  let i = 0;
  for (const { char } of ALL_KANJI) {
    i++;
    const svg = await fetchSvg(char);
    await sleep(60);
    if (!svg) {
      console.warn(`[warn] no KanjiVG svg for ${char} (${toHex(char)})`);
      continue;
    }
    const strokes = extractStrokes(svg);
    if (strokes.length === 0) {
      console.warn(`[warn] no strokes parsed for ${char}`);
      continue;
    }
    results.push({ char, unicode: toHex(char), strokeCount: strokes.length, strokes });

    if (i % 20 === 0) console.log(`progress: ${i}/${ALL_KANJI.length}`);
  }

  await writeFile(
    new URL('../js/data/kanji-strokes.json', import.meta.url),
    JSON.stringify(results, null, 2) + '\n',
    'utf8'
  );
  console.log(`done: wrote ${results.length} entries to js/data/kanji-strokes.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
