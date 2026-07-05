import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.tsx'

interface Agent {
  name: string
  model: string
  provider: string
  online: boolean
  personality?: string
  lastActivity?: string | null
}

const nameLabels: Record<string, string> = {
  ti: 'TI & Infra',
  comercial: 'Comercial',
  marketing: 'Marketing',
  gestor: 'Gestão',
  faturamento: 'Faturamento',
  financeiro: 'Financeiro',
  estoque: 'Estoque',
  dev: 'Desenvolvimento',
}

const agentIcons: Record<string, string> = {
  ti: '⚙', comercial: '💼', marketing: '📣', gestor: '📋',
  faturamento: '💰', financeiro: '📊', estoque: '📦', dev: '💻',
}

export default function AgentsPage() {
  const { token } = useAuth()
  const [agents, setAgents] = useState<Agent[]>([])
  const [selected, setSelected] = useState<Agent | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/agents', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => setAgents(data.agents || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token])

  const fetchDetail = async (name: string) => {
    const res = await fetch(`/api/agents/${name}`, { headers: { 'Authorization': `Bearer ${token}` } })
    if (res.ok) setSelected(await res.json())
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Agentes</h2>
        <p className="text-sm text-white/40 mt-1">Detalhes de cada perfil Hermes</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {agents.map(agent => (
          <button
            key={agent.name}
            onClick={() => fetchDetail(agent.name)}
            className={`text-left backdrop-blur-2xl border rounded-xl p-5 transition-all duration-200 ${
              selected?.name === agent.name
                ? 'bg-white/[0.06] border-purple-500/40'
                : 'bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.05]'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600/30 to-cyan-600/30 border border-white/[0.06] flex items-center justify-center text-lg">
                  {agentIcons[agent.name] || '●'}
                </div>
                <div>
                  <h4 className="font-medium text-sm">{nameLabels[agent.name] || agent.name}</h4>
                  <p className="text-xs text-white/40">{agent.model}</p>
                </div>
              </div>
              <span className={`w-2.5 h-2.5 rounded-full ${agent.online ? 'bg-emerald-500 shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-zinc-600'}`} />
            </div>
            <p className="text-xs text-white/30">Provider: {agent.provider}</p>
          </button>
        ))}
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">{nameLabels[selected.name] || selected.name}</h3>
            <button onClick={() => setSelected(null)} className="text-xs text-white/30 hover:text-white/60">Fechar</button>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-white/40">Modelo:</span>
              <p className="font-medium">{selected.model}</p>
            </div>
            <div>
              <span className="text-white/40">Provider:</span>
              <p className="font-medium">{selected.provider}</p>
            </div>
            <div>
              <span className="text-white/40">Status:</span>
              <p className={`font-medium ${selected.online ? 'text-emerald-400' : 'text-zinc-500'}`}>
                {selected.online ? 'Online' : 'Offline'}
              </p>
            </div>
            {selected.lastActivity && (
              <div>
                <span className="text-white/40">Última atividade:</span>
                <p className="font-medium text-xs">{selected.lastActivity}</p>
              </div>
            )}
          </div>

          {selected.personality && (
            <div>
              <span className="text-xs text-white/40">Personality (SOUL.md):</span>
              <pre className="mt-1 text-xs text-white/60 whitespace-pre-wrap bg-white/[0.02] rounded-lg p-3 border border-white/[0.04]">
                {selected.personality}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
