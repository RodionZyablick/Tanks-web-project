import { pace, STEPS } from './pace';

// Перетаскивание: горизонтальный жест крутит танк, вертикальный остаётся прокруткой
export function orbit(el, state, signal) {
  let x = null;
  el.addEventListener(
    'pointerdown',
    (e) => {
      x = e.clientX;
      el.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  el.addEventListener(
    'pointermove',
    (e) => {
      if (x !== null) {
        state.yaw += (e.clientX - x) * 0.008;
        x = e.clientX;
      }
    },
    { signal },
  );
  for (const n of ['pointerup', 'pointercancel'])
    el.addEventListener(
      n,
      () => {
        x = null;
      },
      { signal },
    );
}
// Ступень, найденная первой сценой, сразу подходит и следующей
let found = 0;

// Рисуем только пока сцена на экране; на слабой видеокарте сами снижаем качество
export function run(canvas, r, fx, frame) {
  const full = Math.min(devicePixelRatio, 1.6),
    gear = pace(found);
  const shift = () => {
    found = gear.level;
    const { scale, samples } = STEPS[found];
    r.setPixelRatio(full * scale);
    fx.smooth(samples);
  };
  shift();
  let on = false,
    id = 0,
    t0 = 0;
  const loop = (t) => {
    if (!on) return;
    id = requestAnimationFrame(loop);
    // При переходе между страницами у холста бывает нулевой размер: деление на него даёт NaN
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const raw = Math.max(0, (t - t0) / 1000);
    t0 = t;
    frame(Math.min(raw, 0.05), t / 1000);
    if (gear.tick(raw)) shift();
  };
  const seen = new IntersectionObserver((e) => {
    const v = e[e.length - 1].isIntersecting;
    if (v !== on) {
      on = v;
      cancelAnimationFrame(id);
      if (on) {
        t0 = performance.now();
        gear.rest();
        id = requestAnimationFrame(loop);
      }
    }
  });
  seen.observe(canvas);
  // Возвращаем остановку: браузер держит мало контекстов WebGL, поэтому отдаём их сразу
  return () => {
    on = false;
    cancelAnimationFrame(id);
    seen.disconnect();
    r.dispose();
    r.forceContextLoss();
  };
}
export function fit(r, cam, canvas, off) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    k = r.getPixelRatio();
  if (canvas.width !== Math.floor(w * k) || canvas.height !== Math.floor(h * k)) {
    r.setSize(w, h, false);
    cam.aspect = w / h;
  }
  const [x, y, d] = off(w, h);
  cam.userData.d = d;
  cam.setViewOffset(w, h, x * w, y * h, w, h);
}
