import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter as Router } from 'react-router-dom'
import { Provider } from 'react-redux'
import { store } from './app/store'
import { ThemeProvider } from './context/ThemeContext'
import { AxiosProvider } from './context/axiosContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <Router>
        <AxiosProvider>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </AxiosProvider>
      </Router>
    </Provider>
  </StrictMode>,
)
