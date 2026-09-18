export type Theme = 'dark' | 'light'

const storageKey = 'maw-theme'

export function getInitialTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(storageKey)
    if (stored === 'dark' || stored === 'light') return stored
  } catch {
    // Storage can be unavailable in private browsing or hardened contexts.
  }

  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
}

export function persistTheme(theme: Theme): void {
  applyTheme(theme)
  try {
    window.localStorage.setItem(storageKey, theme)
  } catch {
    // The visual preference still applies to the current document.
  }
}
