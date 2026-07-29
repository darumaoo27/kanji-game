// kanji-data.json / kanji-strokes.json を一度だけ読み込みメモリにキャッシュする。
let kanjiData = null;
let kanjiStrokes = null;

export async function loadData() {
  if (kanjiData && kanjiStrokes) return;
  const [dataRes, strokesRes] = await Promise.all([
    fetch('js/data/kanji-data.json'),
    fetch('js/data/kanji-strokes.json'),
  ]);
  const dataArr = await dataRes.json();
  const strokesArr = await strokesRes.json();
  kanjiData = new Map(dataArr.map((d) => [d.char, d]));
  kanjiStrokes = new Map(strokesArr.map((d) => [d.char, d]));
}

export function getInfo(char) {
  return kanjiData.get(char);
}

export function getStrokes(char) {
  return kanjiStrokes.get(char);
}

// カリキュラム順(学年配当表の掲載順)を保った学年別リスト
export function getGradeList(grade) {
  return [...kanjiData.values()].filter((d) => d.grade === grade);
}
