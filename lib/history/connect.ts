import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { SCHEMA } from './schema.ts';

/** Общая часть настоящего Postgres и встроенного PGlite. */
export type Db = {
  query<Row>(sql: string, params?: unknown[]): Promise<Row[]>;
  close(): Promise<void>;
};

const EMBEDDED = 'pglite:';
export const isEmbedded = (url: string) => url.startsWith(EMBEDDED);

/**
 * DATABASE_URL может быть адресом Postgres или «pglite:папка»: это Postgres внутри процесса Node.js,
 * он хранит данные в папке и не требует установки. «pglite:memory» ничего не пишет на диск.
 */
export function connect(url: string): Promise<Db> {
  return isEmbedded(url) ? embedded(url.slice(EMBEDDED.length)) : remote(url);
}

async function embedded(folder: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  const path = folder === 'memory' ? undefined : resolve(/* turbopackIgnore: true */ process.cwd(), folder);
  if (path) await mkdir(path, { recursive: true });
  const lite = await PGlite.create(path);
  await lite.exec(SCHEMA);
  return {
    query: async <Row>(sql: string, params?: unknown[]) => (await lite.query<Row>(sql, params)).rows,
    close: () => lite.close(),
  };
}

async function remote(url: string): Promise<Db> {
  const { Pool } = (await import('pg')).default;
  const pool = new Pool({
    connectionString: url,
    max: 5,
    connectionTimeoutMillis: 5000,
    query_timeout: 8000,
  });
  // Без обработчика обрыв простаивающего соединения завершил бы весь процесс
  pool.on('error', (error) => console.error(`История: соединение потеряно, ${error.message}`));
  try {
    await pool.query(SCHEMA);
  } catch (error) {
    await pool.end();
    throw error;
  }
  return {
    query: async <Row>(sql: string, params?: unknown[]) => (await pool.query(sql, params)).rows as Row[],
    close: () => pool.end(),
  };
}
