import { Router } from 'express'
import { createAccessToken, requireApiToken, revokeAccessToken } from '../auth.js'

const router = Router()

// POST /api/auth/token — valida las credenciales configuradas y entrega un token Bearer.
router.post('/token', (request, response) => {
  response.json(createAccessToken(request.body))
})

// DELETE /api/auth/token — invalida el token de la sesión actual.
router.delete('/token', requireApiToken, (request, response) => {
  const accessToken = request.get('authorization').replace(/^Bearer\s+/i, '')
  revokeAccessToken(accessToken)
  response.status(204).end()
})

export default router
