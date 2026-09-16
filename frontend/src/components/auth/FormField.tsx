import type { InputHTMLAttributes } from 'react'

export function FormField({ label, error, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const errorId = error ? `${props.id}-error` : undefined
  return (
    <div>
      <label htmlFor={props.id} className="mb-2 block text-sm font-medium text-slate-200">{label}</label>
      <input {...props} aria-invalid={Boolean(error)} aria-describedby={errorId} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-60" />
      {error && <p id={errorId} className="mt-1.5 text-sm text-rose-400">{error}</p>}
    </div>
  )
}
