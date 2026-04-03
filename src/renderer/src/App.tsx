import React from 'react'
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import { Mic, Clock, Settings, Mic2 } from 'lucide-react'
import RecordPage from './pages/RecordPage'
import HistoryPage from './pages/HistoryPage'
import SettingsPage from './pages/SettingsPage'

function AppContent() {
  const location = useLocation()
  
  const navItemClass = (path: string) => `
    flex items-center gap-3 p-3 rounded-xl transition-all duration-200
    ${location.pathname === path 
      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 font-medium' 
      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}
  `

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-800">
      <nav className="w-64 bg-white border-r border-slate-200/60 p-5 flex flex-col gap-2">
        <div className="flex items-center gap-3 px-2 mb-8 mt-2">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
            <Mic2 className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600">AI 课代表</h1>
        </div>
        
        <Link to="/" className={navItemClass('/')}>
          <Mic className="w-5 h-5" />
          录制主控台
        </Link>
        <Link to="/history" className={navItemClass('/history')}>
          <Clock className="w-5 h-5" />
          历史记录
        </Link>
        <Link to="/settings" className={navItemClass('/settings')}>
          <Settings className="w-5 h-5" />
          系统设置
        </Link>
      </nav>
      
      <main className="flex-1 p-8 overflow-auto">
        <div className="max-w-6xl mx-auto h-full">
          <div style={{ display: location.pathname === '/' ? 'block' : 'none', height: '100%' }}>
            <RecordPage />
          </div>
          <Routes>
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  )
}

export default App