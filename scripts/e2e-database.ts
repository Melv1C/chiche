import { databaseName, isE2eDatabaseName } from './database-names';
import { prepareLocalDatabase } from './local-database';

const name = databaseName(process.env.DATABASE_URL ?? '');

if (!isE2eDatabaseName(name)) {
  throw new Error(`Refusing to recreate "${name}": only a <name>_e2e database is throwaway.`);
}

await prepareLocalDatabase({ drop: true });
