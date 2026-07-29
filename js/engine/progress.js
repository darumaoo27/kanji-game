// localStorageで漢字ごとのスター(0〜3)とユニットの進捗を管理する。
const STORAGE_KEY = 'kanjiGame:progress:v1';
export const UNIT_SIZE = 10;

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function save(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getStars(char) {
  const data = load();
  return data[char]?.stars ?? 0;
}

export function recordResult(char, stars) {
  const data = load();
  const prev = data[char];
  data[char] = {
    stars: Math.max(prev?.stars ?? 0, stars),
    attempts: (prev?.attempts ?? 0) + 1,
    lastPlayed: new Date().toISOString(),
  };
  save(data);
}

export function chunkIntoUnits(kanjiList, size = UNIT_SIZE) {
  const units = [];
  for (let i = 0; i < kanjiList.length; i += size) {
    units.push(kanjiList.slice(i, i + size));
  }
  return units;
}

export function unitStats(unitKanjiList) {
  const data = load();
  let totalStars = 0;
  let cleared = 0;
  for (const k of unitKanjiList) {
    const stars = data[k.char]?.stars ?? 0;
    totalStars += stars;
    if (stars > 0) cleared++;
  }
  return {
    totalStars,
    maxStars: unitKanjiList.length * 3,
    cleared,
    total: unitKanjiList.length,
  };
}

// 最初のユニットは常に解放。以降は直前ユニットを1文字以上クリアしていれば解放。
export function isUnitUnlocked(units, index) {
  if (index === 0) return true;
  const prevStats = unitStats(units[index - 1]);
  return prevStats.cleared === prevStats.total;
}
