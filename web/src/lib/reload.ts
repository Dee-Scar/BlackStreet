/** Failed to load one of the app's own script files (usually: a new version was deployed while this tab was open). */
export function isChunkError(e: unknown): boolean {
  const m = String((e as { message?: string })?.message ?? e)
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch|not a valid JavaScript MIME type|Unable to preload CSS/i.test(m)
}

const KEY = 'bs-reload-at'

/** Reload to pick up the new version, at most once every 30 s so a real outage can't cause a reload loop. Returns false if it didn't reload. */
export function reloadForUpdate(): boolean {
  const last = Number(sessionStorage.getItem(KEY) || 0)
  if (Date.now() - last < 30_000) return false
  sessionStorage.setItem(KEY, String(Date.now()))
  location.reload()
  return true
}
