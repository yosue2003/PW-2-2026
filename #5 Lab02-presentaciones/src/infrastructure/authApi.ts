interface TokenResponse {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
}

export async function requestAccessToken(email: string, password: string): Promise<string> {
  let response: Response
  try {
    response = await fetch('/api/auth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor. Comprueba que npm run dev esté activo.')
  }

  const payload = await response.json().catch(() => undefined) as (Partial<TokenResponse> & { error?: string }) | undefined
  if (!response.ok) {
    throw new Error(payload?.error || `La API respondió con HTTP ${response.status}`)
  }
  if (!payload?.accessToken) {
    throw new Error('El servidor no devolvió un token de acceso válido.')
  }

  return payload.accessToken
}

export async function revokeAccessToken(token: string): Promise<void> {
  try {
    await fetch('/api/auth/token', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch {
    // La interfaz cierra la sesión local aunque el servidor ya no responda.
  }
}
