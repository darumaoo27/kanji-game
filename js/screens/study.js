import { getInfo, getStrokes } from '../data/store.js';
import { KANJIVG_SIZE } from '../engine/strokeMatcher.js';

function buildAnimatedSvg(strokes) {
  const paths = strokes
    .map(
      (d, i) =>
        `<path pathLength="100" style="stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset 0.5s ease;" data-i="${i}" d="${d}"/>`
    )
    .join('');
  return `<svg viewBox="0 0 ${KANJIVG_SIZE} ${KANJIVG_SIZE}" class="guide-svg" style="width:100%;height:100%;">${paths}</svg>`;
}

export function renderStudy(container, grade, unitIndex, char) {
  const info = getInfo(char);
  const strokeData = getStrokes(char);

  const kunStr = info.kun.join('、') || 'ー';
  const onStr = info.on.join('、') || 'ー';
  const examples = info.examples.map((e) => `${e.word}(${e.reading})`).join('　');

  container.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="icon-btn" id="back-btn">←</button>
        <h1>おてほん</h1>
        <div style="width:40px"></div>
      </div>
      <div class="study-body">
        <div class="study-svg-wrap" id="svg-wrap">${buildAnimatedSvg(strokeData.strokes)}</div>
        <div class="study-info">
          <div style="font-size:44px;">${char}</div>
          <div class="study-readings">くん: ${kunStr}　　おん: ${onStr}</div>
          ${examples ? `<div class="study-examples">${examples}</div>` : ''}
        </div>
        <button class="secondary-btn" id="replay-btn">もう一度みる</button>
        <button class="primary-btn" id="start-btn">かいてみる</button>
      </div>
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => {
    location.hash = `#/unit/${grade}/${unitIndex}`;
  });

  function playAnimation() {
    const svg = container.querySelector('.guide-svg');
    const paths = svg.querySelectorAll('path');
    paths.forEach((p) => {
      p.style.transition = 'none';
      p.style.strokeDashoffset = '100';
    });
    // reflow を挟んでからアニメーション開始
    void svg.getBoundingClientRect();
    paths.forEach((p, i) => {
      setTimeout(() => {
        p.style.transition = 'stroke-dashoffset 0.5s ease';
        p.style.strokeDashoffset = '0';
      }, i * 550);
    });
  }

  container.querySelector('#replay-btn').addEventListener('click', playAnimation);
  container.querySelector('#start-btn').addEventListener('click', () => {
    location.hash = `#/quiz/${grade}/${unitIndex}/${encodeURIComponent(char)}`;
  });

  setTimeout(playAnimation, 200);
}
