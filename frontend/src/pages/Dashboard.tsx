import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.tsx'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'

interface Agent {
  name: string
  model: string
  provider: string
  online: boolean
  sessionCount?: number
}

interface Stats {
  agents: Agent[]
  sessionsByAgent: { name: string; count: number }[]
  recentActivity: { profile: string; line: string; timestamp: string | null }[]
  totals: { agents: number; online: number; totalSessions: number; totalLogSizeMB: number }
}

const nameLabels: Record<string, string> = {
  ti: 'TI & Infra', comercial: 'Comercial', marketing: 'Marketing', gestor: 'Gestão',
  faturamento: 'Faturamento', financeiro: 'Financeiro', estoque: 'Estoque', dev: 'Desenvolvimento',
}

const agentIcons: Record<string, string> = {
  ti: '⚙', comercial: '💼', marketing: '📣', gestor: '📋',
  faturamento: '💰', financeiro: '📊', estoque: '📦', dev: '💻',
}

const profileColors = ['#a78bfa', '#22d3ee', '#34d399', '#f472b6', '#60a5fa', '#8b5cf6', '#fb923c', '#c084fc']

export default function Dashboard() {
  const { token } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/stats', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  const onlineCount = stats?.agents.filter(a => a.online).length || 0
  const offlineCount = (stats?.agents.length || 0) - onlineCount
  const pieData = [
    { name: 'Online', value: onlineCount },
    { name: 'Offline', value: offlineCount },
  ]

  const sessionData = (stats?.sessionsByAgent || []).map(s => ({
    name: nameLabels[s.name] || s.name,
    sessions: s.count,
  }))

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <p className="text-sm text-white/40 mt-1">Visão geral dos agentes Hermes</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-5">
          <p className="text-xs text-white/40 mb-1">Agentes</p>
          <p className="text-3xl font-bold">{stats?.totals.agents || 0}</p>
        </div>
        <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-5">
          <p className="text-xs text-white/40 mb-1">Online</p>
          <p className="text-3xl font-bold text-emerald-400">{stats?.totals.online || 0}</p>
        </div>
        <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-5">
          <p className="text-xs text-white/40 mb-1">Sessões</p>
          <p className="text-3xl font-bold">{stats?.totals.totalSessions || 0}</p>
        </div>
        <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-5">
          <p className="text-xs text-white/40 mb-1">Logs (MB)</p>
          <p className="text-3xl font-bold">{stats?.totals.totalLogSizeMB.toFixed(1) || '0'}</p>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sessions bar chart */}
        <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-4">Sessões por Agente</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <XAxis dataKey="name" tick={{ fill: '#ffffff66', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#ffffff44', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: 'rgba(10,10,26,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                />
                <Bar dataKey="sessions" radius={[6, 6, 0, 0]} fill="#a78bfa">
                  {sessionData.map((_, i) => (
                    <Cell key={i} fill={profileColors[i % profileColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Online/Offline pie chart */}
        <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-4">Status Online</h3>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  <Cell fill="#34d399" />
                  <Cell fill="#3f3f46" />
                </Pie>
                <Legend
                  formatter={(value) => <span style={{ color: '#ffffff99', fontSize: '12px' }}>{value}</span>}
                />
                <Tooltip
                  contentStyle={{ background: 'rgba(10,10,26,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Agent cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Agentes</h3>
          <Link to="/agents" className="text-xs text-purple-400 hover:text-purple-300 transition-colors">
            Ver todos →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(stats?.agents || []).map(agent => (
            <div
              key={agent.name}
              className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-5 hover:bg-white/[0.05] transition-all duration-200 group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600/30 to-cyan-600/30 border border-white/[0.06] flex items-center justify-center text-lg">
                  {agentIcons[agent.name] || '●'}
                </div>
                <span className={`w-2.5 h-2.5 rounded-full ${agent.online ? 'bg-emerald-500 shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-zinc-600'}`} />
              </div>
              <h4 className="font-medium text-sm mb-1">{nameLabels[agent.name] || agent.name}</h4>
              <p className="text-xs text-white/40">{agent.model}</p>
              <p className="text-xs text-white/30 mt-0.5">{agent.provider}</p>
              {agent.sessionCount !== undefined && (
                <p className="text-xs text-white/20 mt-1">{agent.sessionCount} sessões</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recent activity */}
      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-4">Atividade Recente</h3>
          <div className="space-y-1 font-mono text-xs">
            {stats.recentActivity.slice(0, 5).map((entry, i) => (
              <div key={i} className="flex gap-3 py-1">
                <span className="text-white/30 shrink-0">{entry.timestamp || '—'}</span>
                <span className="text-cyan-400/70 shrink-0">{entry.profile}</span>
                <span className="text-white/50 truncate">{entry.line}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
