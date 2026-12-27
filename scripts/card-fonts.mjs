/**
 * Шрифты для карточки игрока: `node scripts/card-fonts.mjs` после `npm run build`.
 *
 * next/og понимает только ttf, otf и woff, а Next скачивает с Google Fonts woff2, причём кириллица
 * и латиница лежат в разных файлах. Скрипт берёт контуры из этих файлов, фиксирует насыщенность
 * и складывает нужные знаки в один маленький ttf. Запускать нужно, только если меняется шрифт или набор знаков.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const fontkit = require('next/dist/compiled/@next/font/dist/fontkit').default;

const MEDIA = '.next/static/media';
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const CHARS = [...range(0x20, 0x7e), 0xa0, 0xab, 0xbb, 0xb7, 0x401, 0x451, ...range(0x410, 0x44f)];
/** Берём, если есть в шрифте: буквы с диакритикой из названий танков, тире, минус, многоточие, № */
const EXTRA = [...range(0xc0, 0x17f), 0x2013, 0x2014, 0x2026, 0x2116, 0x2212];

const sources = readdirSync(MEDIA)
  .filter((file) => file.endsWith('.woff2'))
  .map((file) => () => open(readFileSync(join(MEDIA, file))));

const open = fontkit.create ?? fontkit;
const pad = (buffer) => Buffer.concat([buffer, Buffer.alloc(-buffer.length & 3)]);
const i16 = (...values) => {
  const out = Buffer.alloc(values.length * 2);
  values.forEach((value, i) => out.writeUInt16BE(Math.round(value) & 0xffff, i * 2));
  return out;
};
const u32 = (...values) => {
  const out = Buffer.alloc(values.length * 4);
  values.forEach((value, i) => out.writeUInt32BE(value >>> 0, i * 4));
  return out;
};

/** Контуры глифа как простая запись glyf: точки [x, y, на кривой]. */
function encode(path) {
  const contours = [];
  let points = [];
  const close = () => {
    const [first] = points;
    const last = points.at(-1);
    if (points.length > 1 && last[2] && first[0] === last[0] && first[1] === last[1]) points.pop();
    if (points.length > 1) contours.push(points);
    points = [];
  };
  for (const { command, args } of path.commands) {
    const a = args.map(Math.round);
    if (command === 'moveTo') {
      close();
      points.push([a[0], a[1], 1]);
    } else if (command === 'lineTo') points.push([a[0], a[1], 1]);
    else if (command === 'quadraticCurveTo') points.push([a[0], a[1], 0], [a[2], a[3], 1]);
    else if (command === 'closePath') close();
    else throw new Error(`Нежданная команда контура: ${command}`);
  }
  close();
  const all = contours.flat();
  if (!all.length) return { data: Buffer.alloc(0), box: null, points: 0, contours: 0 };
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let end = -1;
  const ends = contours.map((contour) => (end += contour.length));
  const deltas = (axis) => all.map((p, i) => p[axis] - (all[i - 1]?.[axis] ?? 0));
  return {
    data: pad(
      Buffer.concat([
        i16(contours.length, ...box, ...ends, 0),
        Buffer.from(all.map((p) => p[2])),
        i16(...deltas(0)),
        i16(...deltas(1)),
      ]),
    ),
    box,
    points: all.length,
    contours: contours.length,
  };
}

/**
 * Насыщенность переменного шрифта. getVariation() из fontkit не работает с woff2,
 * поэтому сдвигаем точки глифов его же обработчиком вариаций.
 */
function fix(create, weight) {
  const font = create();
  if (!font.variationAxes?.wght) return font;
  // точки распаковывает отдельный экземпляр: с заданной насыщенностью распаковка падает
  const plain = create();
  plain.getGlyph(1);
  font._transformedGlyphs = plain._transformedGlyphs;
  font.variationCoords = [weight];
  font.stream.readUInt16 ??= font.stream.readUInt16BE; // опечатка в fontkit: метода без BE нет
  font._transformedGlyphs.forEach((glyph, id) => {
    const parts = glyph.numberOfContours < 0 ? glyph.components : glyph.points;
    if (!parts?.length) return;
    const at = (x, y) => ({ onCurve: true, endContour: true, x, y, copy: () => at(x, y) });
    const points = glyph.points?.length
      ? [...parts]
      : parts.map((component) => Object.assign(at(component.dx, component.dy), { component }));
    points.push(at(0, 0), at(0, 0), at(0, 0), at(0, 0));
    font._variationProcessor.transformPoints(id, points);
    for (const { component, x, y } of points) if (component) Object.assign(component, { dx: x, dy: y });
  });
  return font;
}

function build(family, weight) {
  const parts = sources
    .filter((create) => create().familyName.startsWith(family))
    .map((create) => fix(create, weight));
  if (!parts.length) throw new Error(`${family}: нет файлов в ${MEDIA}, сначала выполните npm run build`);
  const [base] = parts;

  const glyphs = [{ code: null, ...encode({ commands: [] }), advance: base.unitsPerEm / 2 }];
  for (const code of [...CHARS, ...EXTRA].sort((a, b) => a - b)) {
    const font = parts.find((part) => part.hasGlyphForCodePoint(code));
    if (!font && EXTRA.includes(code)) continue;
    if (!font) throw new Error(`${family}: нет знака U+${code.toString(16)}`);
    const glyph = font.glyphForCodePoint(code);
    glyphs.push({ code, ...encode(glyph.path), advance: glyph.advanceWidth });
  }

  const offsets = [0];
  for (const { data } of glyphs) offsets.push(offsets.at(-1) + data.length);
  const boxes = glyphs.flatMap((glyph) => (glyph.box ? [glyph.box] : []));
  const box = [0, 1, 2, 3].map((i) => Math[i < 2 ? 'min' : 'max'](...boxes.map((b) => b[i])));
  const maxAdvance = Math.max(...glyphs.map((glyph) => glyph.advance));
  const max = (key) => Math.max(...glyphs.map((glyph) => glyph[key]));

  // cmap формата 12: по одной группе на знак
  const groups = glyphs.flatMap(({ code }, index) => (code === null ? [] : [code, code, index]));
  const cmap = Buffer.concat([
    i16(0, 1, 3, 10),
    u32(12),
    i16(12, 0),
    u32(16 + groups.length * 4, 0, groups.length / 3, ...groups),
  ]);
  const names = [
    [1, family],
    [2, 'Regular'],
    [4, `${family} ${weight}`],
    [6, `${family}-${weight}`],
  ].map(([id, text]) => [id, Buffer.from(text, 'utf16le').swap16()]);
  let at = 0;
  const name = Buffer.concat([
    i16(0, names.length, 6 + names.length * 12),
    ...names.map(([id, text]) => i16(3, 1, 0x409, id, text.length, (at += text.length) - text.length)),
    ...names.map(([, text]) => text),
  ]);
  const { ascent, descent, lineGap } = base;
  const tables = {
    'OS/2': Buffer.concat([
      i16(4, maxAdvance / 2, weight, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 300, 0),
      Buffer.alloc(10),
      u32(0, 0, 0, 0),
      Buffer.from('NONE'),
      i16(0x40, CHARS[0], EXTRA.at(-1), ascent, descent, lineGap, ascent, -descent),
      u32(0, 0),
      i16(base.xHeight, base.capHeight, 0, 32, 2),
    ]),
    cmap,
    glyf: Buffer.concat(glyphs.map((glyph) => glyph.data)),
    head: Buffer.concat([
      u32(0x10000, 0x10000, 0, 0x5f0f3cf5),
      i16(3, base.unitsPerEm),
      Buffer.alloc(16),
      i16(...box, 0, 8, 2, 1, 0),
    ]),
    hhea: Buffer.concat([
      u32(0x10000),
      i16(ascent, descent, lineGap, maxAdvance, box[0], 0, box[2], 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length),
    ]),
    hmtx: i16(...glyphs.flatMap((glyph) => [glyph.advance, glyph.box?.[0] ?? 0])),
    loca: u32(...offsets),
    maxp: Buffer.concat([
      u32(0x10000),
      i16(glyphs.length, max('points'), max('contours'), 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0),
    ]),
    name,
    post: Buffer.concat([u32(0x30000, 0), i16(-100, 50), u32(0, 0, 0, 0, 0)]),
  };

  const sum = (buffer) => {
    let total = 0;
    for (let i = 0; i < buffer.length; i += 4) total = (total + buffer.readUInt32BE(i)) >>> 0;
    return total;
  };
  const list = Object.entries(tables).map(([tag, data]) => ({ tag, data: pad(data), size: data.length }));
  const power = 2 ** Math.floor(Math.log2(list.length));
  let position = 12 + list.length * 16;
  const header = [u32(0x10000), i16(list.length, power * 16, Math.log2(power), (list.length - power) * 16)];
  for (const { tag, data, size } of list) {
    header.push(Buffer.from(tag), u32(sum(data), position, size));
    position += data.length;
  }
  const file = Buffer.concat([...header, ...list.map((table) => table.data)]);
  const head =
    12 +
    list.length * 16 +
    list
      .slice(
        0,
        list.findIndex((t) => t.tag === 'head'),
      )
      .reduce((n, t) => n + t.data.length, 0);
  file.writeUInt32BE((0xb1b0afba - sum(file)) >>> 0, head + 8);

  const target = `assets/card/${family.toLowerCase()}-${weight}.ttf`;
  writeFileSync(target, file);
  console.log(`${target}: ${glyphs.length} знаков, ${(file.length / 1024).toFixed(1)} КБ`);
}

build('Unbounded', 700);
build('Onest', 500);
