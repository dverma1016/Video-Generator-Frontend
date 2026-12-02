import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'
import './theme.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
)


// This app has no service worker. Another project that once ran on this same address (localhost:5173) may have left one behind,
// which then keeps answering requests ("workbox Router is responding"), so remove any that is registered here.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(registrations => registrations.forEach(registration => registration.unregister())).catch(() => undefined)
  if ('caches' in window) caches.keys().then(keys => keys.forEach(key => caches.delete(key))).catch(() => undefined)
}
