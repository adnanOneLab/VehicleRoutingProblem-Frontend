import * as React from 'react'
import { Routes, Route } from 'react-router-dom'
import { useAuth0 } from '@auth0/auth0-react'
import './App.css'
import LandingPage from './pages/LandingPage'
import LoadingComponent from './components/LoadingComponent'
import UserAccessDenied from './components/UserAccessDenied'
import Layout from './pages/Layout'
import { useGetUserProfileQuery } from './services/userApi'
import { useThemeFavicon } from './hooks/useThemeFavicon'

function Home() {
  return (
    <div className="theme-text-auto">
      <h1 className="text-3xl font-francois mb-2">Home</h1>
      <p className="font-biryani text-base">Welcome to the Wise Sales Agent template app!</p>
    </div>
  )
}

function AppContent() {
  useThemeFavicon()
  const { isLoading, isAuthenticated, user } = useAuth0()
  const { data: userProfile, isLoading: isProfileLoading } = useGetUserProfileQuery(undefined, { skip: !isAuthenticated })

  if (isLoading || (isAuthenticated && isProfileLoading)) {
    return <LoadingComponent />
  }

  if (isAuthenticated && !userProfile?.email) {
    return <UserAccessDenied email={user?.email} name={user?.name} />
  }

  return (
    <Routes>
      <Route path="/auth/callback" element={<LandingPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Home />} />
      </Route>
    </Routes>
  )
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading, loginWithRedirect } = useAuth0()

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      loginWithRedirect()
    }
  }, [isLoading, isAuthenticated, loginWithRedirect])

  if (isLoading) {
    return <LoadingComponent />
  }

  if (!isAuthenticated) {
    return null
  }

  return children
}

function App() {
  return <AppContent />
}

export default App
