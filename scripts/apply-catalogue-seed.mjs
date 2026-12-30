import './seed-catalogue.mjs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL to the target PostgreSQL connection string before applying the seed.')
  process.exit(1)
}
const root = new URL('../', import.meta.url)
const files = process.argv.includes('--migrate')
  ? ['supabase/migrations/202612290001_catalogue.sql', 'supabase/seed.sql', 'supabase/verify-catalogue.sql']
  : ['supabase/seed.sql', 'supabase/verify-catalogue.sql']
for (const file of files) {
  const result = spawnSync('psql', ['--set', 'ON_ERROR_STOP=1', '--file', fileURLToPath(new URL(file, root))], {
    stdio: 'inherit',
    env: { ...process.env, PGDATABASE: process.env.DATABASE_URL }
  })
  if (result.error) { console.error('Could not start psql. Install the PostgreSQL command-line tools.'); process.exit(1) }
  if (result.status !== 0) process.exit(result.status || 1)
}

