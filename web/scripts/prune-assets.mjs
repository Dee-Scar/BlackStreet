// Old builds' files are kept in dist/assets so tabs opened before a deploy keep working.
// This removes the ones older than 30 days so the folder doesn't grow forever.
import { readdirSync, statSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
const dir = fileURLToPath(new URL('../dist/assets/', import.meta.url))
if (existsSync(dir)) {
  const cutoff = Date.now() - 30 * 24 * 3600 * 1000
  let n = 0
  for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).mtimeMs < cutoff) { rmSync(p); n++ } }
  if (n) console.log(`pruned ${n} old asset file(s)`)
}
