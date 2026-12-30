import { useEffect } from 'react'
import { useRouteError } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { isChunkError, reloadForUpdate } from '@/lib/reload'

/** Shown when a screen fails to load or crashes, instead of the router's developer error page. */
export default function RouteError() {
  const err = useRouteError()
  const update = isChunkError(err)
  const reloading = update && typeof window !== 'undefined' && Number(sessionStorage.getItem('bs-reload-at') || 0) > Date.now() - 1000
  useEffect(() => { if (update) reloadForUpdate() }, [update])
  if (import.meta.env.DEV) console.error(err)

  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-6 text-ink">
      <div className="max-w-[360px] text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-[16px] bg-gold/15 text-gold"><RefreshCw className={reloading ? 'size-6 animate-spin' : 'size-6'} /></span>
        <h1 className="mt-5 font-display text-[22px] font-bold">{update ? 'BlackStreet was updated' : 'Something went wrong'}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-3">{update ? 'A newer version is available. Reload to continue where you left off.' : 'This screen hit an error. Reloading usually fixes it.'}</p>
        <div className="mt-6 flex flex-col gap-2.5">
          <button type="button" onClick={() => location.reload()} className="h-12 rounded-[12px] bg-gold font-semibold text-on-gold">Reload</button>
          <button type="button" onClick={() => location.assign('/')} className="h-12 rounded-[12px] border border-line-strong font-medium text-ink-2">Go to home</button>
        </div>
      </div>
    </div>
  )
}
