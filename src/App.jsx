import * as React from 'react'
import { Routes, Route } from 'react-router-dom'
import './App.css'
import { useThemeFavicon } from './hooks/useThemeFavicon'

import TestPage from './pages/TestPage'

function App() {
  useThemeFavicon()

  return (
    <Routes>
      <Route path="/" element={<TestPage />} />
    </Routes>
  )
}

export default App
