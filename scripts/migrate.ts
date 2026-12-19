// WARNING: the Docker image runs this file with plain Node: no path aliases
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error('DATABASE_URL is not set.');
}

const db = drizzle(url);

try {
  await migrate(db, { migrationsFolder: 'drizzle' });

  console.log('Database migrated');
} finally {
  await db.$client.end();
}
