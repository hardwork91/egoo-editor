import { createRoot } from 'react-dom/client'
import { ConfigProvider } from 'antd'
import StudioApp from './StudioApp.jsx'
import { LocaleProvider } from './i18n.jsx'
import { egooTheme } from './theme.js'
import './studio.css'

createRoot(document.getElementById('root')).render(
  <ConfigProvider theme={egooTheme}>
    <LocaleProvider>
      <StudioApp />
    </LocaleProvider>
  </ConfigProvider>,
)
