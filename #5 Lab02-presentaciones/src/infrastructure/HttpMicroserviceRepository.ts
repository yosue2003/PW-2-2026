import type { Project } from '../models/Project.ts'
import type { IProjectRepository } from '../models/ports/IProjectRepository.ts'
import { clearAccessToken, getAccessToken } from './authSession.ts'

/** Project repository backed by the Express REST API. */
export class HttpMicroserviceRepository implements IProjectRepository {
  constructor(private readonly apiBaseUrl = '/api') {}

  async getAll(): Promise<Project[]> {
    return (await this.request<Project[]>('/projects')) ?? []
  }

  async getById(id: string): Promise<Project | undefined> {
    return this.request<Project>(`/projects/${encodeURIComponent(id)}`)
  }

  async save(project: Project): Promise<void> {
    const exists = await this.getById(project.id)
    const path = exists ? `/projects/${encodeURIComponent(project.id)}` : '/projects'
    const method = exists ? 'PUT' : 'POST'

    await this.request<Project>(path, {
      method,
      body: JSON.stringify(project),
    })
  }

  async delete(id: string): Promise<void> {
    await this.request<void>(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' })
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T | undefined> {
    let response: Response
    try {
      const accessToken = getAccessToken()
      response = await fetch(`${this.apiBaseUrl}${path}`, {
        ...init,
        headers: {
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          ...init.headers,
        },
      })
    } catch {
      throw new Error('No se pudo conectar con el servidor REST. Comprueba que npm run dev esté activo.')
    }

    if (response.status === 401) {
      clearAccessToken()
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('auth:expired'))
    }
    if (response.status === 404) return undefined
    if (response.status === 204) return undefined

    const payload = await response.json().catch(() => undefined) as { error?: string } | T | undefined
    if (!response.ok) {
      const message = payload && typeof payload === 'object' && 'error' in payload
        ? payload.error
        : undefined
      throw new Error(message || `La API respondió con HTTP ${response.status}`)
    }

    return payload as T | undefined
  }
}
