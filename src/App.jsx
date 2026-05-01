import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'

import Splash from './screens/Splash.jsx'
import Auth from './screens/Auth.jsx'
import Home from './screens/Home.jsx'
import Scanner from './screens/Scanner.jsx'
import Result from './screens/Result.jsx'
import Profile from './screens/Profile.jsx'
import Community from './screens/Community.jsx'
import Dashboard from './screens/Dashboard.jsx'
import Research from './screens/Research.jsx'
import BottomNav from './components/BottomNav.jsx'
import { useProfile } from './context/ProfileContext.jsx'
import ChatBubble from './components/ChatBubble.jsx'

import './styles/app.css'

const NAV_HIDDEN = ['/', '/auth', '/scanner']
const CHAT_SHOWN = ['/home', '/result', '/profile', '/community', '/dashboard', '/research']

export default function App() {
  const location = useLocation()
  const { isAuthenticated } = useProfile()
  const [splashDone, setSplashDone] = useState(false)

  useEffect(() => {
    if (location.pathname === '/' && !splashDone) {
      const t = setTimeout(() => setSplashDone(true), 2200)
      return () => clearTimeout(t)
    }
  }, [location.pathname, splashDone])

  const showNav = !NAV_HIDDEN.includes(location.pathname)
  const showChat = isAuthenticated && CHAT_SHOWN.some((p) => location.pathname.startsWith(p))

  // After splash, send to auth if not logged in, else home
  const splashTarget = isAuthenticated ? '/home' : '/auth'

  return (
    <div className="phone">
      <Routes>
        <Route path="/" element={splashDone ? <Navigate to={splashTarget} replace /> : <Splash />} />
        <Route path="/auth" element={isAuthenticated ? <Navigate to="/home" replace /> : <Auth />} />
        <Route path="/home" element={isAuthenticated ? <Home /> : <Navigate to="/auth" replace />} />
        <Route path="/scanner" element={isAuthenticated ? <Scanner /> : <Navigate to="/auth" replace />} />
        <Route path="/result/:productId" element={isAuthenticated ? <Result /> : <Navigate to="/auth" replace />} />
        <Route path="/result/scan" element={isAuthenticated ? <Result /> : <Navigate to="/auth" replace />} />
        <Route path="/profile" element={isAuthenticated ? <Profile /> : <Navigate to="/auth" replace />} />
        <Route path="/community" element={isAuthenticated ? <Community /> : <Navigate to="/auth" replace />} />
        <Route path="/dashboard" element={isAuthenticated ? <Dashboard /> : <Navigate to="/auth" replace />} />
        <Route path="/research" element={isAuthenticated ? <Research /> : <Navigate to="/auth" replace />} />
        <Route path="*" element={<Navigate to={isAuthenticated ? '/home' : '/auth'} replace />} />
      </Routes>
      {showNav && <BottomNav />}
      {showChat && <ChatBubble />}
    </div>
  )
}
