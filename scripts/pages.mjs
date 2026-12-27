// Статическая версия для GitHub Pages: главная и сохранённое досье karpo1980.
// Поиску, сравнению и истории нужен сервер, поэтому сборка идёт в копии без них.
// Запуск: node scripts/pages.mjs [/путь-сайта]; результат в .pages/out
import { execSync } from 'node:child_process';
import {
  appendFileSync,
  cpSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const base = process.argv[2] ?? '';
const origin = process.env.PAGES_ORIGIN ?? 'http://localhost:8199';
const root = join(import.meta.dirname, '..');
const copy = join(root, '.pages');

rmSync(copy, { recursive: true, force: true });
for (const item of ['app', 'assets', 'components', 'lib', 'package.json', 'tsconfig.json'])
  cpSync(join(root, item), join(copy, item), { recursive: true });
for (const part of ['api', 'search', 'compare']) rmSync(join(copy, 'app', part), { recursive: true });

const params = `
export const dynamicParams = false;
export const generateStaticParams = () => [{ nick: 'karpo1980' }];
`;
for (const file of ['page.tsx', 'opengraph-image.tsx'])
  appendFileSync(join(copy, 'app/player/[nick]', file), params);
appendFileSync(join(copy, 'app/opengraph-image.tsx'), "\nexport const dynamic = 'force-static';\n");
writeFileSync(
  join(copy, 'next.config.ts'),
  `export default ${JSON.stringify({
    output: 'export',
    basePath: base,
    images: { unoptimized: true },
    serverExternalPackages: ['@electric-sql/pglite'],
    turbopack: { root },
  })};\n`,
);

execSync('npx next build', {
  cwd: copy,
  stdio: 'inherit',
  // Ключ и база в публичную сборку попасть не должны
  env: {
    ...process.env,
    NEXT_PUBLIC_STATIC: '1',
    SITE_URL: origin + base,
    WARGAMING_APP_ID: '',
    DATABASE_URL: '',
  },
});

// GitHub Pages определяет тип файла по расширению, а у карточек его нет
const out = join(copy, 'out');
const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((file) => file.isFile());
for (const file of files) {
  const path = join(file.parentPath, file.name);
  if (/^opengraph-image[^.]*$/.test(file.name)) renameSync(path, `${path}.png`);
  else if (file.name.endsWith('.html'))
    writeFileSync(
      path,
      readFileSync(path, 'utf8').replace(/(\/opengraph-image(?:-\w+)?)(?=[?"\\])/g, '$1.png'),
    );
}
