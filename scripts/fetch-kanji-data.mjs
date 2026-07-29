// kanjiapi.dev (無料・キー不要) から読み・意味・例語を取得し js/data/kanji-data.json を生成する。
// 実行: node scripts/fetch-kanji-data.mjs
import { writeFile } from 'node:fs/promises';
import { ALL_KANJI } from './kanji-list.mjs';

const KNOWN_CHARS = new Set(ALL_KANJI.map((k) => k.char));
const KANA_RE = /^[ぁ-んァ-ヶー]+$/;

// 熟語中の漢字がすべて小1・小2配当漢字(またはかな)であれば、子どもが読めると判断する
function isReadableByKid(word) {
  for (const ch of word) {
    if (KANA_RE.test(ch)) continue;
    if (!KNOWN_CHARS.has(ch)) return false;
  }
  return true;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (i === tries - 1) throw err;
      await sleep(500 * (i + 1));
    }
  }
  return null;
}

function pickFrom(candidates) {
  const seen = new Set();
  const picked = [];
  for (const v of candidates) {
    if (seen.has(v.written)) continue;
    seen.add(v.written);
    picked.push({ word: v.written, reading: v.pronounced });
    if (picked.length >= 2) break;
  }
  return picked;
}

// 学習の例語としてふさわしい(JMdictでpriorityが付く=一般的な語、2文字の熟語)ものを優先して2件選ぶ。
// 段階的に条件を緩め、できるだけ「子どもが読める(既習漢字のみ)」語を優先する。
function pickExamples(words, char) {
  if (!words) return [];
  const base = words
    .flatMap((w) => w.variants ?? [])
    .filter((v) => v && v.written && v.pronounced && v.written.includes(char));

  const tier1 = base.filter((v) => v.written.length === 2 && (v.priorities?.length ?? 0) > 0 && isReadableByKid(v.written));
  if (tier1.length) return pickFrom(tier1);

  const tier2 = base.filter((v) => v.written.length === 2 && (v.priorities?.length ?? 0) > 0);
  if (tier2.length) return pickFrom(tier2);

  const tier3 = base.filter((v) => v.written.length <= 3);
  return pickFrom(tier3);
}

async function main() {
  const results = [];
  let i = 0;
  for (const { char, grade } of ALL_KANJI) {
    i++;
    const info = await fetchJson(`https://kanjiapi.dev/v1/kanji/${encodeURIComponent(char)}`);
    await sleep(80);
    const words = await fetchJson(`https://kanjiapi.dev/v1/words/${encodeURIComponent(char)}`);
    await sleep(80);

    if (!info) {
      console.warn(`[warn] no kanjiapi data for ${char}`);
    }

    results.push({
      char,
      grade,
      strokeCount: info?.stroke_count ?? null,
      kun: (info?.kun_readings ?? []).map((r) => r.replace(/-/g, '')),
      on: info?.on_readings ?? [],
      meaningsEn: info?.meanings ?? [],
      examples: pickExamples(words, char),
    });

    if (i % 20 === 0) console.log(`progress: ${i}/${ALL_KANJI.length}`);
  }

  const missing = results.filter((r) => r.strokeCount === null || (r.kun.length === 0 && r.on.length === 0));
  if (missing.length) {
    console.warn(`[warn] ${missing.length} entries missing data:`, missing.map((m) => m.char).join(' '));
  }

  await writeFile(
    new URL('../js/data/kanji-data.json', import.meta.url),
    JSON.stringify(results, null, 2) + '\n',
    'utf8'
  );
  console.log(`done: wrote ${results.length} entries to js/data/kanji-data.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
