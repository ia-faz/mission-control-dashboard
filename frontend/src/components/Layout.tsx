import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.tsx'
import { useState } from 'react'

const navItems = [
  { to: '/', label: 'Dashboard', icon: '◉' },
  { to: '/agents', label: 'Agentes', icon: '◆' },
  { to: '/logs', label: 'Logs', icon: '◎' },
  { to: '/tasks', label: 'Tasks', icon: '◈' },
  { to: '/settings', label: 'Config', icon: '⚙' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-white font-sans">
      {/* Animated background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl animate-pulse" style={{animationDuration: '8s'}} />
        <div className="absolute -bottom-40 -right-40 w-[30rem] h-[30rem] bg-cyan-600/15 rounded-full blur-3xl animate-pulse" style={{animationDuration: '10s'}} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40rem] h-[40rem] bg-indigo-600/10 rounded-full blur-3xl animate-pulse" style={{animationDuration: '12s'}} />
      </div>

      <div className="relative flex min-h-screen">
        {/* Sidebar */}
        <aside className="w-64 backdrop-blur-2xl bg-white/[0.03] border-r border-white/[0.06] p-6 flex flex-col">
          <div className="mb-8">
            <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
              Mission Control
            </h1>
            <p className="text-xs text-white/40 mt-1">Hermes Dashboard</p>
          </div>

          <nav className="flex-1 space-y-1">
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all duration-200 ${
                    isActive
                      ? 'bg-white/[0.08] text-white shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                      : 'text-white/50 hover:text-white/80 hover:bg-white/[0.04]'
                  }`
                }
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-white/[0.06] pt-4 mt-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-sm font-semibold">
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium">{user?.username}</p>
                <p className="text-xs text-white/40">Admin</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full text-left text-xs text-white/30 hover:text-white/60 transition-colors py-1"
            >
              Sair
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-8 overflow-auto">
          {/* Search bar */}
          <form onSubmit={handleSearch} className="mb-6">
            <div className="relative max-w-md">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar agentes, logs, sessões..."
                className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-2.5 pl-10 text-sm text-white placeholder-white/20 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20 text-sm">⌕</span>
            </div>
          </form>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
