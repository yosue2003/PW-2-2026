import express from 'express'
import projectsRouter from './routes/projects.js'
import { ApiError } from './validation.js'

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.use('/api/projects', projectsRouter)
app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'No existe ese recurso de la API.' })
})

app.use((error, _request, response, _next) => {
  if (error instanceof ApiError) {
    response.status(error.status).json({ error: error.message })
    return
  }
  if (error?.type === 'entity.parse.failed') {
    response.status(400).json({ error: 'El cuerpo de la solicitud no contiene JSON válido.' })
    return
  }
  if (typeof error?.code === 'string' && error.code.startsWith('SQLITE_CONSTRAINT')) {
    response.status(409).json({ error: 'Hay un identificador duplicado o una relación no válida.' })
    return
  }

  console.error(error)
  response.status(500).json({ error: 'Ocurrió un error interno en el servidor.' })
})

export default app
