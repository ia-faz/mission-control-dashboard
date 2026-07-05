import { useEffect, useRef, useCallback } from 'react'

interface WSMessage {
  event: 'init' | 'agent_status' | 'pong'
  data: any
}

const RECONNECT_DELAY = 5000

export function useWebSocket(onMessage: (msg: WSMessage) => void) {
  const wsRef = useRef<WebSocket | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const onMessageRef = useRef(onMessage)
  onMessageRef.current = onMessage

  const connect = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    const url = `${protocol}//${host}/ws`

    const ws = new WebSocket(url)

    ws.onopen = () => {
      console.log('[WS] Connected')
      wsRef.current = ws

      // Keep alive ping every 25s
      intervalRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ action: 'ping' }))
        }
      }, 25000)
    }

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as WSMessage
        onMessageRef.current(msg)
      } catch {}
    }

    ws.onclose = () => {
      console.log('[WS] Disconnected, reconnecting...')
      if (intervalRef.current) clearInterval(intervalRef.current)
      wsRef.current = null
      setTimeout(connect, RECONNECT_DELAY)
    }

    ws.onerror = () => {
      ws.close()
    }
  }, [])

  useEffect(() => {
    connect()
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (wsRef.current) wsRef.current.close()
    }
  }, [connect])
}
