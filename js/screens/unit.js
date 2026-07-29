import { getGradeList } from '../data/store.js';
import { chunkIntoUnits, getStars } from '../engine/progress.js';

export function renderUnit(container, grade, unitIndex) {
  const list = getGradeList(grade);
  const units = chunkIntoUnits(list);
  const unitList = units[unitIndex];

  const tiles = unitList
    .map((k) => {
      const stars = getStars(k.char);
      const starStr = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
      return `
        <button class="kanji-tile" data-char="${k.char}">
          <div>${k.char}</div>
          <div class="tile-stars">${starStr}</div>
        </button>`;
    })
    .join('');

  container.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="icon-btn" id="back-btn">←</button>
        <h1>${grade}年生 ${Number(unitIndex) + 1}回目</h1>
        <div style="width:40px"></div>
      </div>
      <div class="kanji-grid">${tiles}</div>
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => {
    location.hash = `#/home/${grade}`;
  });

  container.querySelectorAll('.kanji-tile').forEach((btn) => {
    btn.addEventListener('click', () => {
      location.hash = `#/study/${grade}/${unitIndex}/${encodeURIComponent(btn.dataset.char)}`;
    });
  });
}
