// Гифки для README: открывает сайт в Edge или Chrome без окна, записывает сцены и собирает GIF в docs/.
// Запуск: npm run gifs [имя сцены]. Другой сайт: SITE=http://localhost:3000, другой браузер: BROWSER=путь
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import sharp from 'sharp';

const SITE = process.env.SITE ?? 'https://rodionzyablick.github.io/Tanks-web-project';
const BROWSER = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PROFILE = mkdtempSync(join(tmpdir(), 'dossier-gifs-'));
const WIDTH = 720;

/** Код каждой сцены выполняется на странице игрока, запись идёт, пока он не закончится. */
const HELPERS = `
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const glide = (ms, step) => new Promise((done) => {
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      step(t);
      t < 1 ? requestAnimationFrame(tick) : done();
    };
    requestAnimationFrame(tick);
  });
  const smooth = (t) => t * t * (3 - 2 * t);
  const jump = (top) => scrollTo({ top, behavior: 'instant' });
  const press = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === text).click();
  const slide = (value) => {
    const input = document.querySelector('#apart');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
`;
const SCENES = {
  // Вспышка выстрела короткая, на 12 кадрах в секунду она теряется
  hero: { fps: 20, play: `await wait(700); press('Выстрелить'); await wait(3600);` },
  ride: {
    play: `
      const ride = document.querySelector('.ride');
      const end = ride.offsetHeight - document.querySelector('.hero').offsetHeight;
      const stops = document.querySelectorAll('.beat').length;
      for (let i = 0; i < stops; i++) {
        await glide(1500, (t) => jump((end * (i + smooth(t))) / stops));
        await wait(900);
      }`,
  },
  hangar: {
    ready: `document.querySelector('#hangar').scrollIntoView({ behavior: 'instant' }); slide(0); await wait(5000);`,
    play: `
      const dots = document.querySelectorAll('.dots button');
      await wait(300);
      await glide(1600, (t) => slide(Math.round(100 * smooth(t))));
      for (const dot of [...dots].slice(1)) { dot.click(); await wait(750); }
      await glide(1300, (t) => slide(Math.round(100 - 100 * smooth(t))));
      dots[0].click();
      await wait(300);`,
  },
  themes: {
    ready: `document.querySelector('#look').click(); await wait(600);`,
    play: `await wait(600); press('Мороз'); await wait(1700); press('Угли'); await wait(1700); press('Сумерки'); await wait(1200);`,
  },
};

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      // Порт браузер выбирает сам и пишет в свою папку
      const [port] = readFileSync(join(PROFILE, 'DevToolsActivePort'), 'utf8').split('\n');
      const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = pages.find(({ type }) => type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Браузер ещё запускается.
    }
    await sleep(200);
  }
  throw new Error('Браузер не ответил.');
}

const browser = spawn(BROWSER, [
  '--headless=new',
  '--remote-debugging-port=0',
  `--user-data-dir=${PROFILE}`,
  '--no-first-run',
  '--hide-scrollbars',
  '--mute-audio',
  'about:blank',
]);
try {
  const socket = new WebSocket(await connect());
  await new Promise((done) => socket.addEventListener('open', done, { once: true }));
  const waiting = new Map();
  let frames = [];
  let last = 0;
  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      waiting.set(++last, { done, fail });
      socket.send(JSON.stringify({ id: last, method, params }));
    });
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data);
    if (method === 'Page.screencastFrame') {
      frames.push({ at: params.metadata.timestamp, image: Buffer.from(params.data, 'base64') });
      void send('Page.screencastFrameAck', { sessionId: params.sessionId });
    }
    if (!id) return;
    const { done, fail } = waiting.get(id);
    waiting.delete(id);
    if (error) fail(new Error(error.message));
    else done(result);
  });
  const run = async (code) => {
    const { exceptionDetails, result } = await send('Runtime.evaluate', {
      expression: `(async () => { ${HELPERS} ${code} })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1120,
    height: 630,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const only = process.argv[2];
  for (const [name, { fps = 12, ready = '', play }] of Object.entries(SCENES)) {
    if (only && only !== name) continue;
    await send('Page.navigate', { url: `${SITE}/player/karpo1980` });
    await sleep(1500);
    await run(`for (let i = 0; i < 60 && !document.querySelector('.hero canvas'); i++) await wait(250);
      if (!document.querySelector('.hero canvas')) throw new Error('3D-сцена не загрузилась');
      await wait(5000); ${ready}`);
    frames = [];
    await send('Page.startScreencast', { format: 'jpeg', quality: 92 });
    await run(play);
    await send('Page.stopScreencast');

    // Кадры приходят неравномерно, поэтому берём ближайший к каждому шагу
    const start = frames[0].at;
    const count = Math.floor((frames.at(-1).at - start) * fps);
    const picked = Array.from({ length: count }, (_, i) =>
      frames.findLast(({ at }) => at <= start + i / fps),
    );
    const images = await Promise.all(
      picked.map(({ image }) =>
        sharp(image).resize(WIDTH).removeAlpha().png({ compressionLevel: 1 }).toBuffer(),
      ),
    );
    const { size } = await sharp(images, { join: { animated: true } })
      .gif({
        delay: images.map(() => Math.round(1000 / fps)),
        loop: 0,
        colours: 128,
        dither: 0.4,
        interFrameMaxError: 10,
        effort: 4,
      })
      .toFile(`docs/${name}.gif`);
    console.log(`${name}: снято ${frames.length}, в гифке ${count}, ${(size / 1e6).toFixed(1)} МБ`);
  }
  await send('Browser.close').catch(() => {});
} finally {
  browser.kill();
}
