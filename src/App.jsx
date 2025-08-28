import { BrowserRouter, Routes, Route } from 'react-router'
import './App.css'

function AppContent() {
  return (
    <div>
      <h1>App Content</h1>
    </div>
  )
}

function App() {

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppContent />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
