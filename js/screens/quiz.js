import { getInfo, getStrokes } from '../data/store.js';
import { CanvasInput } from '../engine/canvasInput.js';
import {
  KANJIVG_SIZE,
  sampleReferencePath,
  matchStroke,
  distanceToScore,
  starsFromScore,
} from '../engine/strokeMatcher.js';
import { recordResult } from '../engine/progress.js';

export function renderQuiz(container, grade, unitIndex, char) {
  const info = getInfo(char);
  const strokeData = getStrokes(char);
  const refStrokes = strokeData.strokes;
  const refSampled = refStrokes.map((d) => sampleReferencePath(d));

  const kunStr = info.kun[0] || info.on[0] || '';

  const guidePaths = refStrokes
    .map((d, i) => `<path data-i="${i}" d="${d}"/>`)
    .join('');

  container.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="icon-btn" id="back-btn">←</button>
        <h1>かいてみよう</h1>
        <div style="width:40px"></div>
      </div>
      <div class="quiz-body">
        <div class="quiz-prompt">
          <div class="reading">${kunStr}</div>
          <div class="hint">よみに あう かんじを なぞってね</div>
        </div>
        <div class="quiz-canvas-wrap" id="canvas-wrap">
          <svg viewBox="0 0 ${KANJIVG_SIZE} ${KANJIVG_SIZE}" class="guide-svg" id="guide-svg">${guidePaths}</svg>
          <canvas id="input-canvas"></canvas>
        </div>
        <div class="stroke-counter" id="stroke-counter">1 / ${refStrokes.length} かく</div>
        <div class="feedback-banner" id="feedback"></div>
        <div class="quiz-actions">
          <button class="secondary-btn" id="clear-btn">クリア</button>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => {
    location.hash = `#/unit/${grade}/${unitIndex}`;
  });

  const wrap = container.querySelector('#canvas-wrap');
  const canvas = container.querySelector('#input-canvas');
  const guideSvg = container.querySelector('#guide-svg');
  const strokeCounterEl = container.querySelector('#stroke-counter');
  const feedbackEl = container.querySelector('#feedback');

  const ctx = canvas.getContext('2d');
  let cssSize = 0;

  function resizeCanvas() {
    const rect = wrap.getBoundingClientRect();
    cssSize = rect.width;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#3a2d1f';
    redrawCommitted();
  }

  let strokeIndex = 0;
  let mistakesOnCurrent = 0;
  const committedRawStrokes = [];
  const committedNormPaths = [];
  let scoreSum = 0;
  let finished = false;

  function redrawCommitted() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const pts of committedRawStrokes) {
      drawPolyline(pts);
    }
  }

  function drawPolyline(points) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }

  function setFeedback(text, cls) {
    feedbackEl.textContent = text;
    feedbackEl.className = `feedback-banner ${cls || ''}`;
  }

  function updateGuideHighlight() {
    guideSvg.querySelectorAll('path').forEach((p, i) => {
      p.classList.toggle('done', i < strokeIndex);
    });
  }

  function finishQuiz() {
    finished = true;
    const overall = scoreSum / refStrokes.length;
    const stars = starsFromScore(overall);
    recordResult(char, stars);
    setTimeout(() => {
      location.hash = `#/summary/${grade}/${unitIndex}/${encodeURIComponent(char)}/${stars}`;
    }, 600);
  }

  const input = new CanvasInput(canvas, {
    onStrokeUpdate(points) {
      drawPolyline(points);
    },
    onStrokeEnd(rawPoints) {
      if (finished) return;
      redrawCommitted();
      const result = matchStroke(refSampled[strokeIndex], rawPoints, cssSize);

      if (result.ok) {
        committedRawStrokes.push(rawPoints);
        drawPolyline(rawPoints);
        const penalty = mistakesOnCurrent === 0 ? 1 : mistakesOnCurrent === 1 ? 0.85 : 0.7;
        scoreSum += distanceToScore(result.avgDist) * penalty;
        strokeIndex++;
        mistakesOnCurrent = 0;
        updateGuideHighlight();
        setFeedback('◯ じょうず!', 'ok');

        if (strokeIndex >= refStrokes.length) {
          strokeCounterEl.textContent = 'できた!';
          finishQuiz();
        } else {
          strokeCounterEl.textContent = `${strokeIndex + 1} / ${refStrokes.length} かく`;
        }
      } else {
        mistakesOnCurrent++;
        redrawCommitted();
        if (result.reversedBetter) {
          setFeedback('むきに 気をつけて!', 'ng');
        } else {
          setFeedback('もういちど!', 'ng');
        }
        if (mistakesOnCurrent >= 2) {
          const hintPath = guideSvg.querySelector(`path[data-i="${strokeIndex}"]`);
          hintPath?.classList.add('done');
          setTimeout(() => hintPath?.classList.remove('done'), 900);
        }
      }
    },
  });

  container.querySelector('#clear-btn').addEventListener('click', () => {
    strokeIndex = 0;
    mistakesOnCurrent = 0;
    committedRawStrokes.length = 0;
    scoreSum = 0;
    finished = false;
    redrawCommitted();
    updateGuideHighlight();
    strokeCounterEl.textContent = `1 / ${refStrokes.length} かく`;
    setFeedback('', '');
  });

  window.addEventListener('resize', resizeCanvas);
  requestAnimationFrame(resizeCanvas);

  container._cleanup = () => {
    input.destroy();
    window.removeEventListener('resize', resizeCanvas);
  };
}
