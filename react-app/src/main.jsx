import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Шрифты подключаются из пакета, а не с Google Fonts: внешний CSS блокировал
// первую отрисовку на ~1.4 с (аудит, BUG-06).
import '@fontsource/cinzel/400.css'
import '@fontsource/cinzel/600.css'
import '@fontsource/cinzel/700.css'
import '@fontsource/crimson-pro/400.css'
import '@fontsource/crimson-pro/600.css'
import '@fontsource/crimson-pro/400-italic.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
