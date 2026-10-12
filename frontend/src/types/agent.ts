export type AgentStatus = 'inactive' | 'active'
export type AgentLanguage = 'en' | 'fr' | 'ar'
export type AgentTone = 'professional' | 'friendly' | 'concise'

export interface Agent {
  id: number
  organization_id: number
  created_by: number
  name: string
  description: string | null
  instructions: string | null
  language: AgentLanguage | null
  tone: AgentTone | null
  status: AgentStatus
  created_at: string
  updated_at: string
}

export interface CreateAgentPayload {
  name: string
  description: string | null
}
