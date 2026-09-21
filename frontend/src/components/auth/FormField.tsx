import type { InputHTMLAttributes, ReactNode } from 'react'

type FormFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
  hint?: string
  trailingAction?: ReactNode
}

export function FormField({ label, error, hint, trailingAction, ...props }: FormFieldProps) {
  const errorId = error ? `${props.id}-error` : undefined
  const hintId = hint && !error ? `${props.id}-hint` : undefined
  const describedBy = [errorId, hintId, props['aria-describedby']].filter(Boolean).join(' ') || undefined

  return (
    <div className="form-field">
      <label htmlFor={props.id}>{label}</label>
      <div className={`form-field__control${error ? ' form-field__control--invalid' : ''}`}>
        <input {...props} aria-invalid={Boolean(error)} aria-describedby={describedBy} />
        {trailingAction && <span className="form-field__action">{trailingAction}</span>}
      </div>
      {hint && !error && <p id={hintId} className="form-field__hint">{hint}</p>}
      {error && <p id={errorId} className="form-field__error"><span aria-hidden="true">!</span>{error}</p>}
    </div>
  )
}
