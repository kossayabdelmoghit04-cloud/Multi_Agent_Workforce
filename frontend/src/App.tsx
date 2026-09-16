import { useEffect, useState } from 'react'

type ApiStatus = 'checking' | 'connected' | 'unavailable'

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')

  useEffect(() => {
    const controller = new AbortController()

    fetch(`${apiUrl}/api/health`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`API returned ${response.status}`)
        const payload = (await response.json()) as { status?: string; service?: string }
        if (payload.status !== 'ok' || payload.service !== 'multi-agent-workforce-api') {
          throw new Error('Unexpected API response')
        }
        setApiStatus('connected')
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setApiStatus('unavailable')
      })

    return () => controller.abort()
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-slate-100">
      <section className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-10 shadow-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
          SaaS platform
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Multi-Agent Workforce</h1>
        <div className="mt-8 flex items-center gap-3" aria-live="polite">
          <span className={`h-3 w-3 rounded-full ${apiStatus === 'connected' ? 'bg-emerald-400' : apiStatus === 'unavailable' ? 'bg-red-400' : 'animate-pulse bg-amber-400'}`} />
          <span className="text-slate-300">
            {apiStatus === 'connected' ? 'API connected' : apiStatus === 'unavailable' ? 'API unavailable' : 'Checking API…'}
          </span>
        </div>
      </section>
    </main>
  )
}

export default App
