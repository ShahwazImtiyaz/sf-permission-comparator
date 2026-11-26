import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// The server embeds a per-launch token in index.html and requires it on every /api call.
const appToken = document.querySelector('meta[name="sf-app-token"]')?.content
const nativeFetch = window.fetch.bind(window)
window.fetch = (input, init = {}) => {
  const url = typeof input === 'string' ? input : (input?.url || '')
  const isApi = url.startsWith('/api/')
  if (isApi && appToken) {
    const headers = new Headers(init.headers || (typeof input !== 'string' ? input.headers : undefined))
    headers.set('X-App-Token', appToken)
    init = { ...init, headers }
  }
  return nativeFetch(input, init).then(res => {
    if (isApi) {
      if (res.ok) {
        sessionStorage.removeItem('sf_app_reload')
      } else if (res.status === 403 && !sessionStorage.getItem('sf_app_reload')) {
        // Server was restarted since this tab loaded: pick up the new token (once).
        res.clone().json().then(b => {
          if (b?.code === 'APP_TOKEN') {
            sessionStorage.setItem('sf_app_reload', '1')
            window.location.reload()
          }
        }).catch(() => {})
      }
    }
    return res
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
