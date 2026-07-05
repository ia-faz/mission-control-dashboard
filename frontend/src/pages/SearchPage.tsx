import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.tsx'
import { useSearchParams } from 'react-router-dom'

interface SearchResult {
  type: string
  profile: string
  match: string
  line?: number
  file?: string
  url: string
}

const typeLabels: Record<string, string> = {
  config: 'Config',
  personality: 'Personalidade',
  session: 'Sessão',
  log: 'Log',
}

const profileColors: Record<string, string> = {
  ti: 'text-cyan-400', comercial: 'text-emerald-400', marketing: 'text-pink-400',
  gestor: 'text-amber-400', faturamento: 'text-blue-400',
  financeiro: 'text-violet-400', estoque: 'text-orange-400', dev: 'text-purple-400',
}

export default function SearchPage() {
  const { token } = useAuth()
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    if (!query.trim()) return
    setLoading(true)
    fetch(`/api/search?q=${encodeURIComponent(query)}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() : { results: [], total: 0 })
      .then(data => {
        setResults(data.results || [])
        setTotal(data.total || 0)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [query, token])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Busca</h2>
        <p className="text-sm text-white/40 mt-1">
          {query ? `Resultados para "${query}"` : 'Digite algo para buscar'}
        </p>
      </div>

      {loading && (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full" />
        </div>
      )}

      {!loading && results.length === 0 && query && (
        <div className="text-center py-12 text-white/30">Nenhum resultado encontrado</div>
      )}

      <div className="space-y-1">
        {results.map((r, i) => (
          <div
            key={i}
            className="flex gap-3 py-2 px-3 rounded-lg hover:bg-white/[0.02] transition-colors"
          >
            <span className={`w-20 shrink-0 text-xs font-semibold ${profileColors[r.profile] || 'text-white/50'}`}>
              {r.profile}
            </span>
            <span className="w-20 shrink-0 text-[10px] text-white/20 uppercase">
              {typeLabels[r.type] || r.type}
            </span>
            <span className="text-sm text-white/60 break-all line-clamp-2">
              {r.match}
            </span>
          </div>
        ))}
      </div>

      {results.length > 0 && (
        <p className="text-xs text-white/20">
          {results.length} de {total} resultados
        </p>
      )}
    </div>
  )
}
