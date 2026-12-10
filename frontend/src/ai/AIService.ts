import type { PlayerBehaviorSnapshot } from './PlayerBehaviorTracker'

export interface AIProfileResponse {
  profile: 'Explorer' | 'Aggressive' | 'Cautious' | 'Resource-Conservative'
  confidence: number
  decision?: Record<string, unknown>
}

export class AIService {
  private readonly baseUrl: string

  constructor(baseUrl = 'http://127.0.0.1:8000') {
    this.baseUrl = baseUrl
  }

  async startSession(): Promise<string | null> {
    try {
      const response = await fetch(`${this.baseUrl}/api/session/start`, { method: 'POST' })
      if (!response.ok) return null
      const data = await response.json() as { session_id: string }
      return data.session_id
    } catch {
      return null
    }
  }

  async sendBehavior(sessionId: string | null, snapshot: PlayerBehaviorSnapshot): Promise<AIProfileResponse | null> {
    if (!sessionId) return null
    try {
      const response = await fetch(`${this.baseUrl}/api/player/behavior`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, behavior: snapshot }),
      })
      if (!response.ok) return null
      return await response.json() as AIProfileResponse
    } catch {
      return null
    }
  }

  async endSession(sessionId: string): Promise<boolean> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/session/end?session_id=${encodeURIComponent(sessionId)}`,
        { method: 'POST' },
      )
      return response.ok
    } catch {
      return false
    }
  }
}
