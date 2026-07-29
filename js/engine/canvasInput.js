// キャンバス上のポインタ入力を1画(ストローク)ごとの点列にまとめて渡す。
export class CanvasInput {
  constructor(canvas, { onStrokeStart, onStrokeUpdate, onStrokeEnd } = {}) {
    this.canvas = canvas;
    this.onStrokeStart = onStrokeStart;
    this.onStrokeUpdate = onStrokeUpdate;
    this.onStrokeEnd = onStrokeEnd;
    this.points = [];
    this.drawing = false;

    this._down = this._down.bind(this);
    this._move = this._move.bind(this);
    this._up = this._up.bind(this);

    canvas.addEventListener('pointerdown', this._down);
    canvas.addEventListener('pointermove', this._move);
    canvas.addEventListener('pointerup', this._up);
    canvas.addEventListener('pointercancel', this._up);
    canvas.addEventListener('pointerleave', this._up);
    canvas.style.touchAction = 'none';
  }

  _toLocal(evt) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: evt.clientX - rect.left,
      y: evt.clientY - rect.top,
    };
  }

  _down(evt) {
    evt.preventDefault();
    this.canvas.setPointerCapture(evt.pointerId);
    this.drawing = true;
    this.points = [this._toLocal(evt)];
    this.onStrokeStart?.(this.points.slice());
  }

  _move(evt) {
    if (!this.drawing) return;
    evt.preventDefault();
    this.points.push(this._toLocal(evt));
    this.onStrokeUpdate?.(this.points.slice());
  }

  _up(evt) {
    if (!this.drawing) return;
    this.drawing = false;
    const finished = this.points.slice();
    this.points = [];
    if (finished.length >= 2) {
      this.onStrokeEnd?.(finished);
    }
  }

  destroy() {
    this.canvas.removeEventListener('pointerdown', this._down);
    this.canvas.removeEventListener('pointermove', this._move);
    this.canvas.removeEventListener('pointerup', this._up);
    this.canvas.removeEventListener('pointercancel', this._up);
    this.canvas.removeEventListener('pointerleave', this._up);
  }
}
