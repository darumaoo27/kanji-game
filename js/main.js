import { loadData } from './data/store.js';
import { renderHome } from './screens/home.js';
import { renderUnit } from './screens/unit.js';
import { renderStudy } from './screens/study.js';
import { renderQuiz } from './screens/quiz.js';
import { renderSummary } from './screens/summary.js';

const app = document.getElementById('app');

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const parts = raw.split('/').filter(Boolean);
  return parts;
}

function render() {
  if (app._cleanup) {
    app._cleanup();
    app._cleanup = null;
  }

  const [route, ...params] = parseHash();

  switch (route) {
    case 'unit':
      renderUnit(app, Number(params[0]), Number(params[1]));
      break;
    case 'study':
      renderStudy(app, Number(params[0]), Number(params[1]), decodeURIComponent(params[2]));
      break;
    case 'quiz':
      renderQuiz(app, Number(params[0]), Number(params[1]), decodeURIComponent(params[2]));
      break;
    case 'summary':
      renderSummary(
        app,
        Number(params[0]),
        Number(params[1]),
        decodeURIComponent(params[2]),
        Number(params[3])
      );
      break;
    case 'home':
    default:
      renderHome(app, Number(params[0]) || 1);
      break;
  }
}

async function main() {
  app.innerHTML = '<div class="screen"><div class="summary-body">よみこみちゅう...</div></div>';
  await loadData();
  window.addEventListener('hashchange', render);
  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

main();
