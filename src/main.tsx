import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App'
import { Crash } from './components/Crash'
import { hydrate } from './store'
import { startNotifications } from './lib/notify'
import { startAutoCopy } from './lib/autocopy'

hydrate().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Crash>
        <App />
      </Crash>
    </StrictMode>,
  )
  void startNotifications()
  startAutoCopy()
})
