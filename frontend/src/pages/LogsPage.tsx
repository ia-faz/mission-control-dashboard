import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../context/AuthContext.tsx'

interface LogEntry {
  profile: string
  file: string
  line: string
  timestamp: string | null
}

const profileColors: Record<string, string> = {
  ti: 'text-cyan-400',
  comercial: 'text-emerald-400',
  marketing: 'text-pink-400',
  gestor: 'text-amber-400',
  faturamento: 'text-blue-400',
  financeiro: 'text-violet-400',
  estoque: 'text-orange-400',
  dev: 'text-purple-400',
}

const profiles = ['ti', 'comercial', 'marketing', 'gestor', 'faturamento', 'financeiro', 'estoque', 'dev']

export default function LogsPage() {
  const { token } = useAuth()
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [filter, setFilter] = useState<string>('')
  const [loading, setLoading] = useState(true)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    const url = filter ? `/api/logs/${filter}?lines=50` : '/api/logs?limit=50'
    const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } })
    if (!res.ok) { setLoading(false); return }
    const data = await res.json()

    if (filter) {
      // Single profile returns { logs: string[] }
      const entries = (data.logs || []).map((line: string) => ({
        profile: filter,
        file: data.file,
        line,
        timestamp: null,
      }))
      setLogs(entries)
    } else {
      setLogs(data.logs || [])
    }
    setLoading(false)
  }, [token, filter])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Logs</h2>
          <p className="text-sm text-white/40 mt-1">Atividade recente dos agentes</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setFilter('')}
            className={`px-3 py-1.5 rounded-lg text-xs transition-all ${
              !filter ? 'bg-white/[0.08] text-white' : 'bg-white/[0.03] text-white/40 hover:text-white/60'
            }`}
          >
            Todos
          </button>
          {profiles.map(p => (
            <button
              key={p}
              onClick={() => setFilter(p)}
              className={`px-3 py-1.5 rounded-lg text-xs transition-all ${
                filter === p ? 'bg-white/[0.08] text-white' : 'bg-white/[0.03] text-white/40 hover:text-white/60'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full" />
        </div>
      )}

      {!loading && logs.length === 0 && (
        <div className="text-center py-12 text-white/30">Nenhum log encontrado</div>
      )}

      <div className="space-y-1 font-mono text-xs">
        {logs.map((entry, i) => (
          <div
            key={i}
            className="flex gap-3 py-1.5 px-3 rounded-lg hover:bg-white/[0.02] transition-colors"
          >
            <span className={`w-20 shrink-0 font-semibold ${profileColors[entry.profile] || 'text-white/50'}`}>
              {entry.profile}
            </span>
            <span className="text-white/30 w-32 shrink-0">
              {entry.timestamp || '—'}
            </span>
            <span className="text-white/60 break-all line-clamp-1">
              {entry.line}
            </span>
          </div>
        ))}
      </div>

      {logs.length > 0 && (
        <button
          onClick={fetchLogs}
          className="text-xs text-white/30 hover:text-white/60 transition-colors"
        >
          ↻ Atualizar
        </button>
      )}
    </div>
  )
}
