export function FormAlert({ message, success = false }: { message?: string; success?: boolean }) {
  if (!message) return null
  return <div role={success ? 'status' : 'alert'} className={`rounded-xl border px-4 py-3 text-sm ${success ? 'border-emerald-800 bg-emerald-950/50 text-emerald-300' : 'border-rose-900 bg-rose-950/50 text-rose-300'}`}>{message}</div>
}
