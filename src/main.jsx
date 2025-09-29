import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter as Router } from 'react-router-dom'
import { Provider } from 'react-redux'
import { store } from './app/store'
import Auth0ProviderWithHistory from './context/auth0-provider-with-history'
import { ThemeProvider } from './context/ThemeContext'
import { AxiosProvider } from './context/axiosContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <Router>
        <Auth0ProviderWithHistory>
          <AxiosProvider>
            <ThemeProvider>
              <App />
            </ThemeProvider>
          </AxiosProvider>
        </Auth0ProviderWithHistory>
      </Router>
    </Provider>
  </StrictMode>,
)
