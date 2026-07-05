import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.tsx'

interface User {
  id: number
  username: string
  role: string
  created_at: string
}

export default function SettingsPage() {
  const { token } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  // New user form
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')

  // Change password
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword2, setNewPassword2] = useState('')
  const [pwMessage, setPwMessage] = useState('')

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    const res = await fetch('/api/users', { headers: { 'Authorization': `Bearer ${token}` } })
    if (res.ok) {
      const data = await res.json()
      setUsers(data.users || [])
    }
    setLoading(false)
  }

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage('')
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ username: newUsername, password: newPassword }),
    })
    if (res.ok) {
      setNewUsername('')
      setNewPassword('')
      setMessage('Usuário criado!')
      fetchUsers()
    } else {
      const err = await res.json()
      setMessage(err.error || 'Erro ao criar usuário')
    }
  }

  const deleteUser = async (id: number, username: string) => {
    if (!confirm(`Deletar usuário "${username}"?`)) return
    const res = await fetch(`/api/users/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` },
    })
    if (res.ok) {
      setMessage(`Usuário "${username}" removido`)
      fetchUsers()
    } else {
      const err = await res.json()
      setMessage(err.error || 'Erro ao deletar')
    }
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwMessage('')
    const res = await fetch('/api/auth/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ currentPassword, newPassword: newPassword2 }),
    })
    if (res.ok) {
      setCurrentPassword('')
      setNewPassword2('')
      setPwMessage('Senha alterada!')
    } else {
      const err = await res.json()
      setPwMessage(err.error || 'Erro ao alterar senha')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold">Configurações</h2>
        <p className="text-sm text-white/40 mt-1">Gerenciar usuários e senha</p>
      </div>

      {/* User list */}
      <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-6">
        <h3 className="text-lg font-semibold mb-4">Usuários</h3>
        <div className="space-y-2">
          {users.map(u => (
            <div key={u.id} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-white/[0.03]">
              <div>
                <span className="text-sm font-medium">{u.username}</span>
                <span className="text-xs text-white/30 ml-2">{u.role}</span>
              </div>
              <button
                onClick={() => deleteUser(u.id, u.username)}
                className="text-xs text-red-400/60 hover:text-red-400 transition-colors"
              >
                Remover
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Create user */}
      <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-6">
        <h3 className="text-lg font-semibold mb-4">Novo Usuário</h3>
        <form onSubmit={createUser} className="space-y-3">
          <input
            type="text"
            value={newUsername}
            onChange={e => setNewUsername(e.target.value)}
            placeholder="Usuário"
            className="w-full bg-white/[0.04] border border-white/[0.08] rounded-lg px-4 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-purple-500/50"
            required
          />
          <input
            type="password"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            placeholder="Senha"
            className="w-full bg-white/[0.04] border border-white/[0.08] rounded-lg px-4 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-purple-500/50"
            required
          />
          <button
            type="submit"
            className="bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:from-purple-500 hover:to-cyan-500 transition-all"
          >
            Criar
          </button>
        </form>
        {message && <p className="text-xs text-emerald-400 mt-2">{message}</p>}
      </div>

      {/* Change password */}
      <div className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-xl p-6">
        <h3 className="text-lg font-semibold mb-4">Alterar Senha</h3>
        <form onSubmit={changePassword} className="space-y-3">
          <input
            type="password"
            value={currentPassword}
            onChange={e => setCurrentPassword(e.target.value)}
            placeholder="Senha atual"
            className="w-full bg-white/[0.04] border border-white/[0.08] rounded-lg px-4 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-purple-500/50"
            required
          />
          <input
            type="password"
            value={newPassword2}
            onChange={e => setNewPassword2(e.target.value)}
            placeholder="Nova senha"
            className="w-full bg-white/[0.04] border border-white/[0.08] rounded-lg px-4 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-purple-500/50"
            required
          />
          <button
            type="submit"
            className="bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:from-purple-500 hover:to-cyan-500 transition-all"
          >
            Alterar Senha
          </button>
        </form>
        {pwMessage && <p className="text-xs text-emerald-400 mt-2">{pwMessage}</p>}
      </div>
    </div>
  )
}
