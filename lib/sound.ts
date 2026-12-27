/**
 * Звук сцены. Готовых записей нет: мотор, выстрел, ветер и далёкие залпы собираются в браузере
 * через Web Audio. Пока звук не включили кнопкой, ничего не создаётся.
 */

type Rig = {
  ctx: AudioContext;
  master: GainNode;
  engine: AudioBufferSourceNode;
  engineGain: GainNode;
  engineTone: BiquadFilterNode;
  noise: AudioBuffer;
};

const LOUD = 0.55;
let rig: Rig | null = null;
let on = false;
let near = false;
const listeners = new Set<() => void>();

export const soundOn = () => on;
export const soundOff = () => false;
export function subscribeSound(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function buffer(ctx: AudioContext, seconds: number, fill: (data: Float32Array, rate: number) => void) {
  const made = ctx.createBuffer(1, Math.round(ctx.sampleRate * seconds), ctx.sampleRate);
  fill(made.getChannelData(0), ctx.sampleRate);
  return made;
}

/** Дизель на холостых: вспышки в цилиндрах с неровной силой, каждая глухой удар с шумом. */
function diesel(data: Float32Array, rate: number) {
  const cylinders = [1, 0.72, 0.9, 0.64, 0.96, 0.78, 0.86, 0.6, 1, 0.7, 0.84, 0.76];
  const step = data.length / 96;
  for (let n = 0; n < 96; n++) {
    const from = Math.floor(n * step + (n % 12 === 0 ? 0 : (Math.random() - 0.5) * step * 0.16));
    const power = (cylinders[n % 12] ?? 1) * (0.9 + Math.random() * 0.2);
    let soft = 0;
    for (let i = 0; i < rate * 0.09; i++) {
      const t = i / rate;
      soft += (Math.random() * 2 - 1 - soft) * 0.16;
      const hit = Math.sin(t * 2 * Math.PI * 58) * Math.exp(-t * 34) + soft * Math.exp(-t * 46) * 1.3;
      // Хвост последнего удара переходит в начало, поэтому стыка в петле не слышно
      const at = (from + i + data.length) % data.length;
      data[at] = (data[at] ?? 0) + hit * power * 0.42;
    }
  }
}

function assemble(): Rig {
  const ctx = new AudioContext();
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -14;
  limit.ratio.value = 8;
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(limit).connect(ctx.destination);

  const noise = buffer(ctx, 3, (data) => {
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  });

  const engine = ctx.createBufferSource();
  engine.buffer = buffer(ctx, 2.4, diesel);
  engine.loop = true;
  const engineTone = ctx.createBiquadFilter();
  engineTone.frequency.value = 420;
  const engineGain = ctx.createGain();
  engineGain.gain.value = 0.34;
  engine.connect(engineTone).connect(engineGain).connect(master);
  engine.start();

  const wind = ctx.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 430;
  band.Q.value = 0.8;
  const gust = ctx.createOscillator();
  gust.frequency.value = 0.11;
  const depth = ctx.createGain();
  depth.gain.value = 190;
  gust.connect(depth).connect(band.frequency);
  const windGain = ctx.createGain();
  windGain.gain.value = 0.07;
  wind.connect(band).connect(windGain).connect(master);
  wind.start();
  gust.start();

  return { ctx, master, engine, engineGain, engineTone, noise };
}

function settle() {
  if (!rig) return;
  const { ctx, master } = rig;
  const audible = on && near && !document.hidden;
  master.gain.setTargetAtTime(audible ? LOUD : 0, ctx.currentTime, 0.12);
  if (audible) void ctx.resume();
  // Затихший звук не тратит процессор: через секунду останавливаем и сам контекст
  else setTimeout(() => (on && near && !document.hidden ? undefined : void ctx.suspend()), 1000);
}

/** Вызывать только из обработчика нажатия: иначе браузер не разрешит звук. */
export function toggleSound() {
  if (!rig) {
    rig = assemble();
    document.addEventListener('visibilitychange', settle);
  }
  on = !on;
  settle();
  listeners.forEach((listener) => listener());
}

/** Сцена на экране или нет. Вне сцены звук затихает. */
export function hearScene(visible: boolean) {
  near = visible;
  settle();
}

export function engineSpeed(speed: number) {
  if (!rig || !on) return;
  const now = rig.ctx.currentTime;
  rig.engine.playbackRate.setTargetAtTime(1 + speed * 0.75, now, 0.25);
  rig.engineGain.gain.setTargetAtTime(0.34 + speed * 0.24, now, 0.2);
  rig.engineTone.frequency.setTargetAtTime(420 + speed * 700, now, 0.2);
}

function burst(
  { ctx, master, noise }: Rig,
  shape: {
    type?: BiquadFilterType;
    from: number;
    to: number;
    loud: number;
    last: number;
    wait?: number;
    side?: number;
  },
) {
  const at = ctx.currentTime + (shape.wait ?? 0);
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const tone = ctx.createBiquadFilter();
  tone.type = shape.type ?? 'lowpass';
  tone.frequency.setValueAtTime(shape.from, at);
  tone.frequency.exponentialRampToValueAtTime(shape.to, at + shape.last);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(shape.loud, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + shape.last);
  const pan = ctx.createStereoPanner();
  pan.pan.value = shape.side ?? 0;
  source.connect(tone).connect(gain).connect(pan).connect(master);
  source.start(at, Math.random());
  source.stop(at + shape.last + 0.05);
}

function thump({ ctx, master }: Rig, from: number, to: number, loud: number, last: number) {
  const at = ctx.currentTime;
  const wave = ctx.createOscillator();
  wave.frequency.setValueAtTime(from, at);
  wave.frequency.exponentialRampToValueAtTime(to, at + last * 0.7);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(loud, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + last);
  wave.connect(gain).connect(master);
  wave.start(at);
  wave.stop(at + last + 0.05);
}

const ready = () => (rig && on && near && !document.hidden ? rig : null);

/** Выстрел: щелчок, удар, раскат, два отзвука от леса и лязг затвора. */
export function shotSound() {
  const now = ready();
  if (!now) return;
  burst(now, { type: 'highpass', from: 2400, to: 900, loud: 0.8, last: 0.07 });
  burst(now, { from: 5200, to: 110, loud: 1.5, last: 1.5 });
  thump(now, 105, 27, 1.5, 0.7);
  burst(now, { from: 900, to: 90, loud: 0.34, last: 1.4, wait: 0.42, side: -0.6 });
  burst(now, { from: 620, to: 80, loud: 0.22, last: 1.8, wait: 0.8, side: 0.6 });
  for (const [wait, pitch] of [
    [0.72, 1900],
    [0.95, 1300],
  ] as const)
    burst(now, { type: 'bandpass', from: pitch, to: pitch * 0.8, loud: 0.3, last: 0.09, wait });
}

/** Залп за горизонтом: сначала видно вспышку, звук приходит позже. */
export function boomSound(side: number) {
  const now = ready();
  if (now) burst(now, { from: 190, to: 45, loud: 0.5, last: 2.4, wait: 1.1, side: side * 1.5 });
}
