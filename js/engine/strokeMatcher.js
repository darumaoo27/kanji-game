// お手本(KanjiVGのSVGパス)と、ユーザーがキャンバスになぞった1画を比較して
// 形・向きのズレを採点する。
export const KANJIVG_SIZE = 109; // KanjiVGのSVGは全て viewBox="0 0 109 109"
const SAMPLE_COUNT = 24;
const MATCH_DIST_THRESHOLD = 0.16; // 正規化距離(0〜1想定)のしきい値。緩め寄りで開始。

let hiddenSvg = null;
let hiddenPath = null;

function getHiddenPath() {
  if (!hiddenPath) {
    hiddenSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    hiddenSvg.setAttribute('width', '0');
    hiddenSvg.setAttribute('height', '0');
    hiddenSvg.style.position = 'absolute';
    hiddenSvg.style.visibility = 'hidden';
    hiddenPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    hiddenSvg.appendChild(hiddenPath);
    document.body.appendChild(hiddenSvg);
  }
  return hiddenPath;
}

// SVGパス文字列を等間隔にサンプリングし、0..1に正規化した点列にする。
export function sampleReferencePath(d, n = SAMPLE_COUNT) {
  const path = getHiddenPath();
  path.setAttribute('d', d);
  const len = path.getTotalLength();
  const points = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    const p = path.getPointAtLength(t * len);
    points.push({ x: p.x / KANJIVG_SIZE, y: p.y / KANJIVG_SIZE });
  }
  return points;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// 点列を弧長で等間隔にリサンプリングする(生の描線点は密度がバラバラなため)。
function resampleByArcLength(points, n = SAMPLE_COUNT) {
  if (points.length === 1) return Array(n).fill(points[0]);
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    cum.push(cum[i - 1] + dist(points[i - 1], points[i]));
  }
  const total = cum[cum.length - 1];
  if (total === 0) return Array(n).fill(points[0]);

  const out = [];
  let seg = 1;
  for (let i = 0; i < n; i++) {
    const target = (i / (n - 1)) * total;
    while (seg < cum.length - 1 && cum[seg] < target) seg++;
    const segStart = cum[seg - 1];
    const segEnd = cum[seg];
    const segLen = segEnd - segStart || 1;
    const t = (target - segStart) / segLen;
    const a = points[seg - 1];
    const b = points[seg];
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return out;
}

function avgDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += dist(a[i], b[i]);
  return sum / a.length;
}

// canvasの正方形サイズを基準にユーザーの点列を0..1へ正規化する。
export function normalizeUserPoints(rawPoints, canvasSize) {
  return rawPoints.map((p) => ({ x: p.x / canvasSize, y: p.y / canvasSize }));
}

// 1画分の採点。refPoints は sampleReferencePath 済みの参照点列。
export function matchStroke(refPoints, rawUserPoints, canvasSize) {
  const userNorm = normalizeUserPoints(rawUserPoints, canvasSize);
  const userSampled = resampleByArcLength(userNorm, refPoints.length);

  const forward = avgDistance(refPoints, userSampled);
  const reversed = avgDistance(refPoints, userSampled.slice().reverse());

  const ok = forward <= MATCH_DIST_THRESHOLD;
  const reversedBetter = !ok && reversed <= MATCH_DIST_THRESHOLD && reversed < forward;

  return {
    ok,
    reversedBetter,
    avgDist: forward,
  };
}

// 距離を0〜1のスコアに変換(完全一致=1, しきい値到達=0)。
export function distanceToScore(avgDist) {
  return Math.max(0, 1 - avgDist / MATCH_DIST_THRESHOLD);
}

export function starsFromScore(score) {
  if (score >= 0.85) return 3;
  if (score >= 0.6) return 2;
  if (score > 0) return 1;
  return 0;
}
