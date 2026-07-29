import { getGradeList } from '../data/store.js';
import { chunkIntoUnits, unitStats, isUnitUnlocked } from '../engine/progress.js';

export function renderHome(container, grade) {
  const list = getGradeList(grade);
  const units = chunkIntoUnits(list);

  const tabs = [1, 2]
    .map(
      (g) => `<button class="grade-tab ${g === grade ? 'active' : ''}" data-grade="${g}">${g}年生</button>`
    )
    .join('');

  const unitCards = units
    .map((unitList, i) => {
      const unlocked = isUnitUnlocked(units, i);
      const stats = unitStats(unitList);
      const preview = unitList.map((k) => k.char).join('');
      const stars = stats.total ? Math.round((stats.totalStars / stats.maxStars) * 3) : 0;
      const starStr = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
      return `
        <button class="unit-card ${unlocked ? '' : 'locked'}" data-unit="${i}" ${
        unlocked ? '' : 'disabled'
      }>
          <div class="unit-badge">${i + 1}</div>
          <div class="unit-info">
            <div class="unit-title">${unlocked ? preview : '？？？？？？？？？？'}</div>
            <div class="unit-kanji-preview">${stats.cleared}/${stats.total} かんじ クリア</div>
          </div>
          <div class="unit-stars">${unlocked ? starStr : '🔒'}</div>
        </button>`;
    })
    .join('');

  container.innerHTML = `
    <div class="screen">
      <div class="topbar"><h1>かんじ れんしゅう</h1></div>
      <div class="grade-tabs">${tabs}</div>
      <div class="unit-map">${unitCards}</div>
      <div class="footer-note">筆順データ: KanjiVG (CC BY-SA) / 読み・意味: kanjiapi.dev</div>
    </div>
  `;

  container.querySelectorAll('.grade-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      location.hash = `#/home/${btn.dataset.grade}`;
    });
  });

  container.querySelectorAll('.unit-card:not(.locked)').forEach((btn) => {
    btn.addEventListener('click', () => {
      location.hash = `#/unit/${grade}/${btn.dataset.unit}`;
    });
  });
}
