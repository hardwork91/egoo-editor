import { createRoot } from 'react-dom/client'
import StudioApp from './StudioApp.jsx'
import { LocaleProvider } from './i18n.jsx'
import './studio.css'

createRoot(document.getElementById('root')).render(
  <LocaleProvider>
    <StudioApp />
  </LocaleProvider>,
)
