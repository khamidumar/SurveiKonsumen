import { requireDatabaseUrl } from './lib/cli-env.js';
import { databaseName } from './lib/guard.js';
import { runMigrations } from './lib/migrator.js';

const url = requireDatabaseUrl();
try {
  const ran = await runMigrations(url, { log: (m) => console.log(m) });
  console.log(
    ran.length
      ? `[migrate] ${ran.length} migrasi diterapkan ke "${databaseName(url)}".`
      : `[migrate] "${databaseName(url)}" sudah mutakhir.`,
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
