import { QueryClient } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { preloadCheckout, routeFor } from './routes'
import './index.css'

declare global {
  interface Window {
    /** Purchase button pressed before the page finished loading (see index.html). */
    __sgEarly?: string
    __sgReady?: boolean
  }
}

const start = () => {
  // The page already shows its content (written at build time). It is replaced
  // here, not "hydrated", because prices depend on each visitor's currency.
  createRoot(document.getElementById('root')!).render(<App queryClient={new QueryClient()} />)

  requestAnimationFrame(() => setTimeout(() => {
    window.__sgReady = true
    if (window.__sgEarly) {
      document.querySelector<HTMLButtonElement>(`[data-early="${CSS.escape(window.__sgEarly)}"]`)?.click()
      window.__sgEarly = undefined
    }
  }, 50))

  const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 2000))
  idle(() => { preloadCheckout().catch(() => undefined) })
}

// Get this page's code first, so the ready-made content is never replaced by a spinner.
routeFor(window.location.pathname).preload().then(start, start)

// After a new version is published, an open page may ask for code files that no
// longer exist: load the page again (once) instead of showing a blank screen.
window.addEventListener('vite:preloadError', (event) => {
  try {
    if (sessionStorage.getItem('sg_reloaded') === window.location.pathname) return
    sessionStorage.setItem('sg_reloaded', window.location.pathname)
  } catch {
    return
  }
  event.preventDefault()
  window.location.reload()
})
