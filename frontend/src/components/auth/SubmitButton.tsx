export function SubmitButton({ loading, children }: { loading: boolean; children: string }) {
  return <button type="submit" disabled={loading} className="w-full rounded-xl bg-cyan-400 px-4 py-3 font-bold text-slate-950 transition hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Please wait…' : children}</button>
}
