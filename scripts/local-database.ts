import { execFileSync } from 'node:child_process';

import { Client } from 'pg';

import { assertLocalDatabase } from './assert-local-db';
import { databaseName, withDatabase } from './database-names';

/**
 * Create the database DATABASE_URL names if it does not exist, dropping it first with `drop`, then
 * migrate it. Refuses a database that is not on localhost.
 */
export async function prepareLocalDatabase({ drop }: { drop: boolean }) {
  const url = assertLocalDatabase(process.env.DATABASE_URL);
  const name = databaseName(url);

  const client = new Client({ connectionString: withDatabase(url, 'postgres') });

  await client.connect();

  try {
    if (drop) {
      await client.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);

      console.log(`Dropped database ${name}`);
    }

    const existing = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);

    if (existing.rowCount === 0) {
      await client.query(`CREATE DATABASE "${name}"`);

      console.log(`Created database ${name}`);
    }
  } finally {
    await client.end();
  }

  execFileSync('node', ['scripts/migrate.ts'], { stdio: 'inherit' });
}
