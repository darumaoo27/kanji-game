import { getInfo, getGradeList } from '../data/store.js';
import { chunkIntoUnits } from '../engine/progress.js';

const MESSAGES = {
  3: 'かんぺき!すごいね!',
  2: 'よくできました!',
  1: 'できた!もう少しで もっと上手になるよ',
  0: 'つぎは がんばろう!',
};

export function renderSummary(container, grade, unitIndex, char, stars) {
  const info = getInfo(char);
  const starStr =
    `<span>${'★'.repeat(stars)}</span>` + `<span class="off">${'★'.repeat(3 - stars)}</span>`;

  const list = getGradeList(grade);
  const units = chunkIntoUnits(list);
  const unitList = units[unitIndex];
  const idxInUnit = unitList.findIndex((k) => k.char === char);
  const nextChar = unitList[idxInUnit + 1]?.char;

  container.innerHTML = `
    <div class="screen">
      <div class="summary-body">
        <div class="summary-kanji">${char}</div>
        <div class="summary-stars">${starStr}</div>
        <div class="summary-msg">${MESSAGES[stars]}</div>
        <div class="study-readings">くん: ${info.kun.join('、') || 'ー'}　おん: ${info.on.join('、') || 'ー'}</div>
        <div style="display:flex; gap:12px; margin-top:12px;">
          <button class="secondary-btn" id="unit-btn">いちらんへ</button>
          ${nextChar ? '<button class="primary-btn" id="next-btn">つぎの かんじ</button>' : ''}
        </div>
      </div>
    </div>
  `;

  container.querySelector('#unit-btn').addEventListener('click', () => {
    location.hash = `#/unit/${grade}/${unitIndex}`;
  });

  const nextBtn = container.querySelector('#next-btn');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      location.hash = `#/study/${grade}/${unitIndex}/${encodeURIComponent(nextChar)}`;
    });
  }
}
