import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { ApiError } from './validation.js'

const activeTokens = new Map()
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function configuredCredentials() {
  const email = process.env.API_USER_EMAIL?.trim().toLowerCase()
  const password = process.env.API_USER_PASSWORD
  return email && password ? { email, password } : undefined
}

function constantTimeEqual(left, right) {
  const leftHash = createHash('sha256').update(String(left)).digest()
  const rightHash = createHash('sha256').update(String(right)).digest()
  return timingSafeEqual(leftHash, rightHash)
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex')
}

function tokenLifetimeSeconds() {
  const configured = Number(process.env.API_TOKEN_TTL_SECONDS ?? 3600)
  return Number.isSafeInteger(configured) && configured > 0 ? configured : 3600
}

function removeExpiredTokens(now = Date.now()) {
  for (const [hash, session] of activeTokens) {
    if (session.expiresAt <= now) activeTokens.delete(hash)
  }
}

export function createAccessToken(body) {
  const credentials = configuredCredentials()
  if (!credentials) {
    throw new ApiError(503, 'La autenticación no está configurada en el servidor.')
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Envía un correo y una contraseña válidos.')
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (!emailPattern.test(email) || !password) {
    throw new ApiError(400, 'Envía un correo y una contraseña válidos.')
  }

  const emailMatches = constantTimeEqual(email, credentials.email)
  const passwordMatches = constantTimeEqual(password, credentials.password)
  if (!emailMatches || !passwordMatches) {
    throw new ApiError(401, 'Correo o contraseña incorrectos.')
  }

  const now = Date.now()
  removeExpiredTokens(now)
  const expiresIn = tokenLifetimeSeconds()
  const accessToken = randomBytes(32).toString('base64url')
  activeTokens.set(tokenHash(accessToken), {
    email: credentials.email,
    expiresAt: now + expiresIn * 1000,
  })

  return { accessToken, tokenType: 'Bearer', expiresIn }
}

export function revokeAccessToken(token) {
  activeTokens.delete(tokenHash(token))
}

export function requireApiToken(request, response, next) {
  const authorization = request.get('authorization') ?? ''
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization)
  if (!match) {
    response.status(401).json({ error: 'No autorizado. Inicia sesión para obtener un token.' })
    return
  }

  const hash = tokenHash(match[1])
  const session = activeTokens.get(hash)
  if (!session || session.expiresAt <= Date.now()) {
    activeTokens.delete(hash)
    response.status(401).json({ error: 'Token inválido o vencido. Inicia sesión de nuevo.' })
    return
  }

  request.auth = { email: session.email }
  next()
}
