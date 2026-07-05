import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../context/AuthContext.tsx'

interface Task {
  id: number
  profile: string
  title: string
  status: string
  source_id: string
  created_at: string
  updated_at: string
}

const PROFILE_NAMES = ['ti', 'comercial', 'marketing', 'gestor', 'faturamento', 'financeiro', 'estoque', 'dev']

const profileColors: Record<string, string> = {
  ti: 'border-cyan-500/30 bg-cyan-500/10',
  comercial: 'border-emerald-500/30 bg-emerald-500/10',
  marketing: 'border-pink-500/30 bg-pink-500/10',
  gestor: 'border-amber-500/30 bg-amber-500/10',
  faturamento: 'border-blue-500/30 bg-blue-500/10',
  financeiro: 'border-violet-500/30 bg-violet-500/10',
  estoque: 'border-orange-500/30 bg-orange-500/10',
  dev: 'border-purple-500/30 bg-purple-500/10',
}

const agentIcons: Record<string, string> = {
  ti: '⚙', comercial: '💼', marketing: '📣', gestor: '📋',
  faturamento: '💰', financeiro: '📊', estoque: '📦', dev: '💻',
}

const nameLabels: Record<string, string> = {
  ti: 'TI', comercial: 'Comercial', marketing: 'Marketing', gestor: 'Gestão',
  faturamento: 'Faturamento', financeiro: 'Financeiro', estoque: 'Estoque', dev: 'Dev',
}

const columns = [
  { key: 'pending', label: 'Pendente', color: 'text-amber-400' },
  { key: 'in_progress', label: 'Em Andamento', color: 'text-blue-400' },
  { key: 'completed', label: 'Concluído', color: 'text-emerald-400' },
  { key: 'cancelled', label: 'Cancelado', color: 'text-zinc-500' },
]

const nextStatus: Record<string, string> = {
  pending: 'in_progress',
  in_progress: 'completed',
  completed: 'cancelled',
  cancelled: 'pending',
}

export default function TasksPage() {
  const { token } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [filterProfile, setFilterProfile] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newProfile, setNewProfile] = useState('ti')
  const [creating, setCreating] = useState(false)

  const fetchTasks = useCallback(async () => {
    const params = new URLSearchParams()
    if (filterProfile) params.set('profile', filterProfile)
    if (searchQuery) params.set('q', searchQuery)
    const qs = params.toString()
    const res = await fetch(`/api/tasks${qs ? `?${qs}` : ''}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (res.ok) {
      const data = await res.json()
      setTasks(data.tasks || [])
    }
    setLoading(false)
  }, [token, filterProfile, searchQuery])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const updateStatus = async (id: number, currentStatus: string) => {
    const newStatus = nextStatus[currentStatus] || 'pending'
    const res = await fetch(`/api/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ status: newStatus }),
    })
    if (res.ok) {
      setTasks(prev => prev.map(t => t.id === id ? { ...t, status: newStatus } : t))
    }
  }

  const createTask = async () => {
    if (!newTitle.trim()) return
    setCreating(true)
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ profile: newProfile, title: newTitle.trim() }),
    })
    if (res.ok) {
      const data = await res.json()
      setTasks(prev => [data.task, ...prev])
      setNewTitle('')
      setShowCreate(false)
    }
    setCreating(false)
  }

  const getColumnTasks = (status: string) => {
    let filtered = tasks.filter(t => t.status === status)
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      filtered = filtered.filter(t => t.title.toLowerCase().includes(q) || t.profile.includes(q))
    }
    return filtered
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
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold">Tasks</h2>
          <p className="text-sm text-white/40 mt-1">Kanban de tarefas dos agentes</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreate(true)}
            className="text-xs px-3 py-1.5 rounded-lg bg-purple-500/20 border border-purple-500/30 text-purple-300 hover:bg-purple-500/30 transition-colors"
          >
            + Nova Task
          </button>
          <button onClick={fetchTasks} className="text-xs text-white/30 hover:text-white/60 transition-colors">
            ↻ Atualizar
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <select
          value={filterProfile}
          onChange={e => { setFilterProfile(e.target.value); setLoading(true) }}
          className="text-xs bg-white/[0.03] border border-white/[0.06] rounded-lg px-3 py-1.5 text-white/60 outline-none focus:border-purple-500/40"
        >
          <option value="">Todos os perfis</option>
          {PROFILE_NAMES.map(p => (
            <option key={p} value={p}>{nameLabels[p] || p}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Buscar tasks..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="text-xs bg-white/[0.03] border border-white/[0.06] rounded-lg px-3 py-1.5 text-white/60 outline-none focus:border-purple-500/40 w-48 placeholder:text-white/20"
        />
      </div>

      {/* Create Task Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Nova Task</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-white/40 block mb-1">Título</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="Descreva a tarefa..."
                  className="w-full text-sm bg-white/[0.03] border border-white/[0.06] rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500/40 placeholder:text-white/20"
                  autoFocus
                  onKeyDown={e => e.key === 'Enter' && createTask()}
                />
              </div>
              <div>
                <label className="text-xs text-white/40 block mb-1">Perfil</label>
                <select
                  value={newProfile}
                  onChange={e => setNewProfile(e.target.value)}
                  className="w-full text-sm bg-white/[0.03] border border-white/[0.06] rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500/40"
                >
                  {PROFILE_NAMES.map(p => (
                    <option key={p} value={p}>{nameLabels[p] || p}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowCreate(false)}
                className="text-xs px-4 py-2 rounded-lg border border-white/[0.06] text-white/40 hover:text-white/60 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={createTask}
                disabled={creating || !newTitle.trim()}
                className="text-xs px-4 py-2 rounded-lg bg-purple-500/20 border border-purple-500/30 text-purple-300 hover:bg-purple-500/30 transition-colors disabled:opacity-40"
              >
                {creating ? 'Criando...' : 'Criar Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Kanban Columns */}
      <div className="grid grid-cols-4 gap-4">
        {columns.map(col => (
          <div key={col.key}>
            <h3 className={`text-sm font-semibold mb-3 ${col.color}`}>
              {col.label}
              <span className="text-white/30 ml-2">({getColumnTasks(col.key).length})</span>
            </h3>
            <div className="space-y-2 min-h-[200px]">
              {getColumnTasks(col.key).map(task => (
                <button
                  key={task.id}
                  onClick={() => updateStatus(task.id, task.status)}
                  className={`w-full text-left backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 hover:bg-white/[0.05] transition-all duration-200 ${
                    profileColors[task.profile] || ''
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-base">{agentIcons[task.profile] || '●'}</span>
                    <span className="text-xs text-white/40">{nameLabels[task.profile] || task.profile}</span>
                  </div>
                  <p className="text-sm leading-snug line-clamp-2">{task.title}</p>
                  {task.updated_at && (
                    <p className="text-[10px] text-white/20 mt-2">
                      {new Date(task.updated_at).toLocaleDateString('pt-BR')}
                    </p>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {tasks.length === 0 && (
        <div className="text-center py-12 text-white/30">Nenhuma task encontrada</div>
      )}
    </div>
  )
}
