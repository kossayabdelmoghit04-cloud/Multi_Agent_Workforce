export type SessionInvalidationHandler = () => void

let handler: SessionInvalidationHandler | null = null
let invalidated = false

export function setSessionInvalidationHandler(nextHandler: SessionInvalidationHandler): () => void {
  handler = nextHandler

  return () => {
    if (handler === nextHandler) handler = null
  }
}

export function invalidateSession(): void {
  if (invalidated || handler === null) return
  invalidated = true
  handler()
}

export function markSessionAuthenticated(): void {
  invalidated = false
}
