export function SubmitButton({ loading, children, loadingLabel = 'Please wait…' }: { loading: boolean; children: string; loadingLabel?: string }) {
  return (
    <button type="submit" disabled={loading} className="submit-button" aria-busy={loading}>
      {loading && <span className="submit-button__spinner" aria-hidden="true" />}
      <span>{loading ? loadingLabel : children}</span>
      {!loading && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>}
    </button>
  )
}
