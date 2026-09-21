export function FormAlert({ message, success = false }: { message?: string; success?: boolean }) {
  if (!message) return null
  return (
    <div role={success ? 'status' : 'alert'} aria-live={success ? 'polite' : 'assertive'} className={`form-alert form-alert--${success ? 'success' : 'error'}`}>
      <span className="form-alert__icon" aria-hidden="true">{success ? '✓' : '!'}</span>
      <span>{message}</span>
    </div>
  )
}
